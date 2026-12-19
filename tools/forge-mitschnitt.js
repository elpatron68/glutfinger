// Mitschnitt der WebHID-Kommunikation von ANVIL Forge (app.anvil.gg).
// In die Chrome-Konsole einfügen, BEVOR die Tastatur in Forge verbunden wird.
//   __mark('Text')  – Markierung setzen (vor jeder Aktion in Forge)
//   __save()        – Mitschnitt als forge-log.json in den Downloads-Ordner speichern
(() => {
  const log = (window.__log = []);
  const t0 = performance.now();
  const hex = (d) => {
    const b = d instanceof ArrayBuffer ? new Uint8Array(d) : new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
    return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join(' ');
  };
  const h4 = (n) => n.toString(16).padStart(4, '0');
  const info = (dev) =>
    `${dev.productName} ${h4(dev.vendorId)}:${h4(dev.productId)} [` +
    dev.collections.map((c) => h4(c.usagePage) + '/' + h4(c.usage)).join(',') + ']';
  const add = (e) => log.push({ t: Math.round(performance.now() - t0), ...e });

  const P = HIDDevice.prototype;
  const watched = new WeakSet();
  const watch = (dev) => {
    if (watched.has(dev)) return;
    watched.add(dev);
    dev.addEventListener('inputreport', (e) =>
      add({ dir: 'in', dev: info(dev), id: e.reportId, data: hex(e.data) }));
  };

  for (const name of ['sendReport', 'sendFeatureReport']) {
    const orig = P[name];
    P[name] = function (id, data) {
      watch(this);
      add({ dir: name === 'sendReport' ? 'out' : 'feature-out', dev: info(this), id, data: hex(data) });
      return orig.call(this, id, data);
    };
  }
  const recvFeature = P.receiveFeatureReport;
  P.receiveFeatureReport = async function (id) {
    const r = await recvFeature.call(this, id);
    add({ dir: 'feature-in', dev: info(this), id, data: hex(r) });
    return r;
  };
  const open = P.open;
  P.open = async function () {
    const r = await open.call(this);
    watch(this);
    add({ dir: 'open', dev: info(this) });
    return r;
  };
  const request = navigator.hid.requestDevice.bind(navigator.hid);
  navigator.hid.requestDevice = async (opts) => {
    add({ dir: 'request', filters: JSON.stringify(opts) });
    const devs = await request(opts);
    devs.forEach((d) => add({ dir: 'granted', dev: info(d) }));
    return devs;
  };
  // Falls Forge die Tastatur schon geöffnet hat: Antworten trotzdem mitschneiden
  navigator.hid.getDevices().then((ds) => ds.filter((d) => d.opened).forEach(watch));

  window.__mark = (text) => { add({ dir: 'mark', text }); console.log('Markiert:', text); };
  window.__save = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(log, null, 1)], { type: 'application/json' }));
    a.download = 'forge-log.json';
    a.click();
    console.log(`Gespeichert: ${log.length} Einträge`);
  };
  console.log('Mitschnitt läuft. __mark("…") vor jeder Aktion, am Ende __save().');
})();
