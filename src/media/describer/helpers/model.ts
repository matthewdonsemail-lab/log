import type { Tensor } from '@huggingface/transformers'
import { DESCRIBE_PROMPT, MAX_NEW_TOKENS, REPETITION_PENALTY, VISION_DTYPE, VISION_MODEL, WORDS_PROMPT } from '../types'
import type { Describer } from '../types'
import { localRunAttrs, revisionOf } from '../../../models/manifest/index'
import { sidesToAdd, tilesOf, wordsOf } from './words'
import { timed } from '../../../observability/timing/index'
import { hfCacheDir, pinnedModelReady } from '../../../models/store/index'

export async function loadDescriber(model = VISION_MODEL): Promise<Describer> {
  const { AutoModelForImageTextToText, AutoProcessor, env, RawImage } = await import('@huggingface/transformers')
  env.cacheDir = hfCacheDir()
  await pinnedModelReady(model)
  const revision = revisionOf(model)
  const processor = await AutoProcessor.from_pretrained(model, { revision })
  const vision = await AutoModelForImageTextToText.from_pretrained(model, { dtype: VISION_DTYPE, device: 'cpu', revision })
  const opened = async (input: string | Uint8Array) => (typeof input === 'string' ? await RawImage.read(input) : await RawImage.fromBlob(new Blob([input]))).rgb()
  const ask = (sent: Awaited<ReturnType<typeof opened>>, prompt: string) => timed('inference', async () => {
    const image = await sent.pad(sidesToAdd(sent.width, sent.height))
    const messages = [{ role: 'user', content: [{ type: 'image' }, { type: 'text', text: prompt }] }]
    const text = processor.apply_chat_template(messages, { add_generation_prompt: true }) as string
    const inputs = await processor(image, text, { add_special_tokens: false })
    const output = (await vision.generate({ ...inputs, max_new_tokens: MAX_NEW_TOKENS, do_sample: false, repetition_penalty: REPETITION_PENALTY })) as Tensor
    const length = (inputs.input_ids as { dims: number[] }).dims.at(-1) ?? 0
    const [answer] = processor.batch_decode(output.slice(...([null, [length, null]] as unknown as Parameters<Tensor["slice"]>)), { skip_special_tokens: true }) as string[]
    return answer.trim()
  }, localRunAttrs(model))
  return {
    model,
    describe: async (input: string | Uint8Array, prompt = DESCRIBE_PROMPT) => ask(await opened(input), prompt),
    words: async (input: string | Uint8Array) => {
      const whole = await opened(input)
      const { width, height, boxes } = tilesOf(whole.width, whole.height)
      const sized = width === whole.width ? whole : await whole.resize(width, height)
      const answers: string[] = []
      for (const { left, top, right, bottom } of boxes) answers.push(await ask(boxes.length === 1 ? sized : await sized.clone().crop([left, top, right, bottom]), WORDS_PROMPT))
      return wordsOf(answers)
    },
  }
}
