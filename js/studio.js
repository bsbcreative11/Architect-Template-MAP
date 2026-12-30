// Studio 3D: panel terpasang di ruangan, bentuk sesuai gambar struktur
// ukuran dalam mm: alur = lebar alur, rusuk = lebar rusuk, tinggi = tonjolan rusuk
const PROFIL = {
  "200": { alur: 11.5, rusuk: 18, tinggi: 5 },
  "B": { alur: 20.7, rusuk: 19, tinggi: 20 },
  "C": { alur: 20.6, rusuk: 18.8, tinggi: 18.5 },
};
const TANPA_FOTO = ["WP 18 C"];
const tipeStudio = kode => /^WP 2\d\d$/.test(kode) ? "200" : /^WP \d+ ([BC])$/.exec(kode)?.[1];
const bisaStudio = (k, p) => k.id === "wpc-wall-panel" && !!tipeStudio(p.kode) && !TANPA_FOTO.includes(p.kode);

// Garis potongan panel sepanjang dinding: [x, tonjolan, terang]
function garisProfil({ alur, rusuk, tinggi }, lebar) {
  const c = Math.min(1.5, tinggi / 3), titik = [[0, 0, .75]];
  for (let x = 0; x < lebar * 1000; x += alur + rusuk) {
    const a = x + alur, b = a + rusuk;
    titik.push([a, 0, .62], [a, tinggi - c, .8], [a + c, tinggi, 1], [b - c, tinggi, 1], [b, tinggi - c, .8], [b, 0, .62]);
  }
  const hasil = [];
  for (const [x, z, t] of titik) {
    if (x > lebar * 1000) { const s = hasil[hasil.length - 1]; hasil.push([lebar, s[1], s[2]]); break; }
    hasil.push([x / 1000, z / 1000, t]);
  }
  return hasil;
}

function studio(kodeAwal) {
  const k = data.kategori.find(x => x.id === "wpc-wall-panel");
  const daftar = k.produk.filter(p => bisaStudio(k, p));
  let produkAktif = daftar.find(p => slug(p.kode) === kodeAwal) || daftar.find(p => tipeStudio(p.kode) === "B") || daftar[0];
  const dinding = { belakang: true, kiri: false, kanan: false };
  let furnitur = true, adegan;

  const layar = el("div", { class: "studio-layar" }, el("p", {}, "Menyiapkan studio 3D…"));
  const info_ = el("div", { class: "studio-info" }), pilihan = el("div");
  const tombol = (teks, aktif, klik) => {
    const b = el("button", { type: "button", "aria-pressed": String(aktif) }, teks);
    b.onclick = () => klik(b);
    return b;
  };
  const pakai = () => {
    const p = produkAktif;
    info_.replaceChildren(el("div", {}, el("strong", {}, `${p.kode} · ${p.nama}`),
      el("p", { class: "redup" }, Object.entries(p.spesifikasi).map(([a, b]) => `${a} ${b}`).join(" · "))),
      el("a", { class: "btn garis", href: `#/produk/${k.id}/${slug(p.kode)}` }, "Detail produk"));
    pilihan.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.kode === p.kode)));
    adegan?.pasang();
  };
  ["200", "B", "C"].forEach(t => pilihan.append(el("h4", {}, `Tipe ${t}`), el("div", { class: "contoh-warna" },
    daftar.filter(p => tipeStudio(p.kode) === t).map(p => {
      const b = tombol([el("img", { src: `${berkas(k, p)}-serat.jpg`, alt: "" }), el("span", {}, p.kode.replace("WP ", ""))], false, () => { produkAktif = p; pakai(); });
      b.dataset.kode = p.kode; b.title = p.nama;
      return b;
    }))));

  const saklar = el("div", { class: "saklar" }, Object.keys(dinding).map(n =>
    tombol("Dinding " + n, dinding[n], b => { dinding[n] = !dinding[n]; b.setAttribute("aria-pressed", String(dinding[n])); adegan?.pasang(); })),
    tombol("Furnitur", true, b => { furnitur = !furnitur; b.setAttribute("aria-pressed", String(furnitur)); adegan?.pasang(); }));
  const aksi = el("div", { class: "saklar" },
    tombol("Tampak ruangan", false, () => adegan?.lihat(false)), tombol("Lihat dekat", false, () => adegan?.lihat(true)),
    tombol("Simpan gambar", false, () => adegan?.simpan(produkAktif)));
  [...aksi.children].forEach(b => b.removeAttribute("aria-pressed"));

  Promise.all(["", "/examples/jsm/controls/OrbitControls.js"].map(x => import(`https://cdn.jsdelivr.net/npm/three@0.170.0${x}/+esm`)))
    .then(([T, { OrbitControls }]) => {
      if (!layar.isConnected) return;
      adegan = buatAdegan(T, OrbitControls, layar, () => ({ p: produkAktif, k, dinding, furnitur }));
      adegan.pasang();
    }).catch(e => { console.error(e); layar.replaceChildren(el("p", {}, "Studio 3D tidak bisa dibuka di perangkat ini.")); });
  pakai();

  return [el("section", { class: "wadah" }, el("h2", {}, "Studio 3D"),
    el("p", { class: "redup" }, "Coba WPC Wall Panel di ruangan. Geser untuk memutar, cubit atau scroll untuk memperbesar."),
    el("div", { class: "studio" }, el("div", {}, layar, aksi, info_), el("div", { class: "studio-atur" }, el("h4", {}, "Pasang di"), saklar, pilihan)),
    el("p", { class: "redup kecil" }, "Simulasi: warna dan serat diambil dari foto katalog, bisa berbeda dengan produk asli."))];
}

function buatAdegan(T, OrbitControls, layar, keadaan) {
  const L = 4, D = 3.5; // lebar & kedalaman ruangan (m)
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(2); // 2x supaya garis rusuk yang rapat tidak bergelombang
  layar.replaceChildren(renderer.domElement);
  const scene = new T.Scene();
  scene.background = new T.Color("#e9edf2");
  const kamera = new T.PerspectiveCamera(50, 4 / 3, .05, 30);
  const kontrol = new OrbitControls(kamera, renderer.domElement);
  kontrol.enablePan = false;
  const lampu = new T.DirectionalLight("#fff", 1.4);
  lampu.position.set(1.6, 1.8, 2);
  scene.add(new T.AmbientLight("#fff", 2.1), lampu);
  const gambarUlang = () => renderer.render(scene, kamera);
  kontrol.addEventListener("change", gambarUlang);

  const bahan = warna => new T.MeshLambertMaterial({ color: warna, side: T.DoubleSide });
  const cat = bahan("#e8e2d8"), lantai = bahan("#b9a48a"), kain = bahan("#5b6778"), kayu = bahan("#3f342c"), daun = bahan("#4f7a4a");
  const serat = {}, muat = new T.TextureLoader();
  const tekstur = url => serat[url] ||= Object.assign(muat.load(url, gambarUlang), {
    colorSpace: T.SRGBColorSpace, wrapS: T.MirroredRepeatWrapping, wrapT: T.MirroredRepeatWrapping, anisotropy: 8 });
  let isi = new T.Group(), H = 2.9, pertama = true;

  const bidang = (w, h, m) => new T.Mesh(new T.PlaneGeometry(w, h), m);
  const kotak = (w, h, d, m, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };

  function panel(lebar, profil, map) {
    const g = garisProfil(profil, lebar), pos = [], uv = [], warna = [];
    let u = 0;
    for (let i = 1; i < g.length; i++) {
      const [x1, z1, t1] = g[i - 1], [x2, z2, t2] = g[i];
      const u2 = u + Math.hypot(x2 - x1, z2 - z1) / (profil.rusuk / 1000);
      for (const [x, z, t, uu, y] of [[x1, z1, t1, u, 0], [x2, z2, t2, u2, 0], [x2, z2, t2, u2, H], [x1, z1, t1, u, 0], [x2, z2, t2, u2, H], [x1, z1, t1, u, H]]) {
        pos.push(x - lebar / 2, y, z); uv.push(uu, y / .8 + Math.floor((i - 1) / 6) * .37); // geser serat tiap rusuk agar tidak berulang sama
        const c = new T.Color().setRGB(t, t, t, T.SRGBColorSpace); warna.push(c.r, c.g, c.b);
      }
      u = u2;
    }
    const geo = new T.BufferGeometry();
    [["position", pos, 3], ["uv", uv, 2], ["color", warna, 3]].forEach(([n, a, s]) => geo.setAttribute(n, new T.Float32BufferAttribute(a, s)));
    geo.computeVertexNormals();
    return new T.Mesh(geo, new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide }));
  }

  function pasang() {
    const { p, k, dinding, furnitur } = keadaan();
    const tinggiBaru = parseFloat(p.spesifikasi.Panjang) / 100 || 2.9;
    scene.remove(isi);
    isi.traverse(o => { o.geometry?.dispose(); if (o.material?.vertexColors) o.material.dispose(); });
    isi = new T.Group(); H = tinggiBaru;
    const alas = bidang(L, D, lantai); alas.rotation.x = -Math.PI / 2; isi.add(alas);
    const map = tekstur(`${berkas(k, p)}-serat.jpg`);
    [["belakang", L, 0, -D / 2, 0], ["kiri", D, -L / 2, 0, Math.PI / 2], ["kanan", D, L / 2, 0, -Math.PI / 2]].forEach(([n, w, x, z, putar]) => {
      const grup = new T.Group();
      if (dinding[n]) grup.add(panel(w, PROFIL[tipeStudio(p.kode)], map));
      else { const t = bidang(w, H, cat); t.position.y = H / 2; grup.add(t); }
      grup.position.set(x, 0, z); grup.rotation.y = putar; isi.add(grup);
    });
    if (furnitur) {
      const z = -D / 2 + .55;
      isi.add(kotak(1.9, .28, .8, kain, 0, .24, z), kotak(1.9, .5, .2, kain, 0, .55, z - .3),
        kotak(.18, .5, .8, kain, -1.04, .35, z), kotak(.18, .5, .8, kain, 1.04, .35, z),
        kotak(.9, .05, .5, kayu, 0, .38, z + .95), kotak(.05, .36, .4, kayu, -.38, .18, z + .95), kotak(.05, .36, .4, kayu, .38, .18, z + .95),
        kotak(.3, .34, .3, kayu, 1.55, .17, z - .15));
      const tanaman = new T.Mesh(new T.IcosahedronGeometry(.28, 1), daun); tanaman.position.set(1.55, .6, z - .15); isi.add(tanaman);
    }
    scene.add(isi);
    if (pertama) { pertama = false; lihat(false); }
    gambarUlang();
  }

  function lihat(dekat) {
    if (dekat) {
      kontrol.target.set(1.4, 1.5, -D / 2);
      kamera.position.set(1.9, 1.56, -D / 2 + .34);
      Object.assign(kontrol, { minDistance: .2, maxDistance: 1.5, minAzimuthAngle: -1.3, maxAzimuthAngle: 1.3 });
    } else {
      kontrol.target.set(0, 1.25, -D / 2 + .3);
      // layar tegak (HP) perlu mundur lebih jauh agar ruangan tetap terlihat
      kamera.position.set(.7, 1.6, -D / 2 + (kamera.aspect < 1.1 ? 5 : 4.1));
      Object.assign(kontrol, { minDistance: 1, maxDistance: 6, minAzimuthAngle: -.6, maxAzimuthAngle: .6 });
    }
    Object.assign(kontrol, { minPolarAngle: 1, maxPolarAngle: 1.75 });
    kontrol.update(); gambarUlang();
  }

  const ukur = () => {
    const w = layar.clientWidth, h = layar.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); kamera.aspect = w / h; kamera.updateProjectionMatrix(); gambarUlang();
  };
  const pengamat = new ResizeObserver(ukur);
  pengamat.observe(layar);
  ukur();
  addEventListener("hashchange", () => { pengamat.disconnect(); kontrol.dispose(); renderer.dispose(); renderer.forceContextLoss(); }, { once: true });

  const simpan = p => {
    gambarUlang();
    el("a", { href: renderer.domElement.toDataURL("image/jpeg", .92), download: `${slug(p.kode)}-studio.jpg` }).click();
  };
  return { pasang, lihat, simpan };
}
