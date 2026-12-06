(async (given) => {
      const inline = async (address) => {
        if (!address || address.startsWith("data:")) return address;
        try {
          const blob = await (await fetch(new URL(address, location.href).href)).blob();
          if (blob.size > given.most) return address;
          return await new Promise((done) => {
            const reader = new FileReader();
            reader.onload = () => done(String(reader.result));
            reader.onerror = () => done(address);
            reader.readAsDataURL(blob);
          });
        } catch {
          return address;
        }
      };
      const inlineUrls = async (text, base) => {
        const found = [...text.matchAll(/url\((['"]?)([^'")]+)\1\)/g)];
        let out = text;
        for (const match of found) {
          const raw = match[2] ?? "";
          if (raw.startsWith("data:") || raw.startsWith("#")) continue;
          out = out.split(match[0]).join(`url("${await inline(new URL(raw, base).href)}")`);
        }
        return out;
      };
      const used = (rule) => {
        if (!(rule instanceof CSSStyleRule)) return true;
        try {
          return rule.selectorText.split(",").some((one) => {
            const plain = one.replace(/:not\(\[data-kit-theme="dark"\]\)|\[data-kit-theme="dark"\]/g, "").replace(/::?[a-z-]+(\([^)]*\))?/gi, "").trim() || "*";
            return Boolean(document.querySelector(plain));
          });
        } catch {
          return true;
        }
      };
      const css = [];
      for (const sheet of [...document.styleSheets]) {
        let rules = [];
        try {
          rules = [...sheet.cssRules];
        } catch {
          continue;
        }
        const base = sheet.href ?? location.href;
        css.push(await inlineUrls(rules.filter(used).map((rule) => rule.cssText).join("\n"), base));
      }
      given.asks.cards.forEach((card, at) => {
        const node = document.querySelectorAll(".logCard")[at];
        if (!node) return;
        const pressed = [...node.querySelectorAll("button")].filter((each) => !each.closest(".logPlayerKeys, .logFile, .logTile, .logLineRow"));
        pressed.slice(-card.buttons.length).forEach((each, spot) => {
          const ask = card.buttons[spot]?.ask;
          if (ask) each.setAttribute("logAsk", ask);
        });
      });
      for (const image of [...document.querySelectorAll("img")]) image.setAttribute("src", await inline(image.getAttribute("src") ?? ""));
      for (const styled of [...document.querySelectorAll("[style*='url(']")]) styled.setAttribute("style", await inlineUrls(styled.getAttribute("style") ?? "", location.href));
      const root = document.documentElement;
      const attributes = [...root.attributes].map((each) => `${each.name}="${each.value.replace(/"/g, "&quot;")}"`).join(" ");
      const view = document.querySelector(".logCardsView")?.outerHTML ?? "";
      return `<!doctype html><html ${attributes}><head><meta charset="utf-8"><style>${css.join("\n")}</style><style>html.kitFrame,html.kitFrame body{height:auto!important;overflow:visible!important;background:transparent!important;margin:0}html.kitFrame #kit.frameHost{height:auto!important;width:auto!important}html.kitFrame .logCardsView{position:static!important;overflow:visible!important;display:flex!important;flex-direction:column!important;align-items:flex-start!important;justify-content:flex-start!important;padding:2px 2px 6px!important;gap:10px!important}html.kitFrame .logCardsTitle{display:none!important}</style></head><body><div id="kit" class="frameHost logCards"><div class="frameInner">${view}</div></div></body></html>`;
})
