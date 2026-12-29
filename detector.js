// Finds objects in one picture with YOLOX-Nano. Runs on this device: no picture is ever sent anywhere.
const COCO = 'person,bicycle,car,motorcycle,airplane,bus,train,truck,boat,traffic light,fire hydrant,stop sign,parking meter,bench,bird,cat,dog,horse,sheep,cow,elephant,bear,zebra,giraffe,backpack,umbrella,handbag,tie,suitcase,frisbee,skis,snowboard,sports ball,kite,baseball bat,baseball glove,skateboard,surfboard,tennis racket,bottle,wine glass,cup,fork,knife,spoon,bowl,banana,apple,sandwich,orange,broccoli,carrot,hot dog,pizza,donut,cake,chair,couch,potted plant,bed,dining table,toilet,tv,laptop,mouse,remote,keyboard,cell phone,microwave,oven,toaster,sink,refrigerator,book,clock,vase,scissors,teddy bear,hair drier,toothbrush'.split(',');
const Detector = {
  size: 416,
  async load() {
    if (this.session) return;
    ort.env.wasm.wasmPaths = new URL('engine/', location.href).href;
    ort.env.wasm.numThreads = 1; // more threads need special server settings
    ort.env.wasm.proxy = true;   // keeps speech and warnings running while the model thinks
    this.session = await ort.InferenceSession.create(new URL('model/yolox_nano.onnx', location.href).href, { executionProviders: ['wasm'] });
    this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = this.size;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.grid = [];
    for (const s of [8, 16, 32]) for (let y = 0; y < this.size / s; y++) for (let x = 0; x < this.size / s; x++) this.grid.push([x, y, s]);
  },
  // Returns { boxes, light, contrast }. Boxes are fractions of the picture, 0 to 1.
  async look(source, w, h, minScore) {
    const n = this.size, k = Math.min(n / w, n / h), g = this.ctx;
    g.fillStyle = 'rgb(114,114,114)'; g.fillRect(0, 0, n, n); g.drawImage(source, 0, 0, w * k, h * k);
    const px = g.getImageData(0, 0, n, n).data, input = new Float32Array(3 * n * n), area = n * n;
    let sum = 0, sq = 0, count = 0; const W = Math.floor(w * k), H = Math.floor(h * k);
    for (let i = 0; i < area; i++) {
      const r = px[i * 4], gr = px[i * 4 + 1], b = px[i * 4 + 2];
      input[i] = b; input[area + i] = gr; input[2 * area + i] = r;
      if (i % 7 === 0 && i % n < W && i / n < H) { const l = .3 * r + .59 * gr + .11 * b; sum += l; sq += l * l; count++; }
    }
    const light = sum / count, contrast = Math.sqrt(Math.max(0, sq / count - light * light));
    const out = await this.session.run({ [this.session.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, n, n]) });
    const d = out[this.session.outputNames[0]].data, found = [];
    for (let i = 0; i < this.grid.length; i++) {
      const o = i * 85, obj = d[o + 4]; if (obj < minScore) continue;
      let c = 0; for (let j = 1; j < 80; j++) if (d[o + 5 + j] > d[o + 5 + c]) c = j;
      const score = obj * d[o + 5 + c]; if (score < minScore) continue;
      const [gx, gy, s] = this.grid[i], bw = Math.exp(d[o + 2]) * s, bh = Math.exp(d[o + 3]) * s, cx = (d[o] + gx) * s, cy = (d[o + 1] + gy) * s;
      const x0 = Math.max(0, (cx - bw / 2) / (w * k)), y0 = Math.max(0, (cy - bh / 2) / (h * k)), x1 = Math.min(1, (cx + bw / 2) / (w * k)), y1 = Math.min(1, (cy + bh / 2) / (h * k));
      found.push({ cls: COCO[c], score, x0, y0, x1, y1 });
    }
    found.sort((a, b) => b.score - a.score);
    const boxes = [];
    for (const f of found) if (!boxes.some(b => b.cls === f.cls && iou(b, f) > .5)) boxes.push(f);
    return { boxes, light, contrast };
  }
};
function iou(a, b) {
  const w = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)), h = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)), i = w * h;
  return i / ((a.x1 - a.x0) * (a.y1 - a.y0) + (b.x1 - b.x0) * (b.y1 - b.y0) - i || 1);
}
