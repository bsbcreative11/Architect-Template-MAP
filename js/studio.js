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

// Bagian ruangan yang bisa diisi produk. Tambah produk lain cukup di sini.
const BAGIAN = [
  { id: "panel", nama: "Wall Panel", kategori: ["wpc-wall-panel"] },
  { id: "kiri", nama: "Marmer / Board", kategori: ["uv-board", "wpb-40", "wpb-60"], polos: "Cat polos" },
  { id: "plint", nama: "Plint", kategori: ["plint-lantai"], polos: "Tanpa plint" },
];
// URL foto pertama yang berhasil dimuat, atau null kalau belum ada file-nya
const cariFoto = daftar => new Promise(selesai => {
  const coba = i => {
    if (i >= daftar.length) return selesai(null);
    const img = new Image();
    img.onload = () => selesai(daftar[i]);
    img.onerror = () => coba(i + 1);
    img.src = daftar[i];
  };
  coba(0);
});
const fotoStudio = (k, p) => k.id === "wpc-wall-panel" ? (bisaStudio(k, p) ? [`${berkas(k, p)}-serat.jpg`] : [])
  : k.id === "plint-lantai" ? [`${berkas(k, p)}-serat.jpg`] : jpgPng(berkas(k, p));

function studio(kodeAwal) {
  const cari_ = (idKat, kode) => {
    const k = data.kategori.find(x => x.id === idKat), p = k.produk.find(x => x.kode === kode) || k.produk[0];
    return { k, p, foto: fotoStudio(k, p)[0] };
  };
  const wpc = data.kategori.find(x => x.id === "wpc-wall-panel");
  const awal = wpc.produk.find(p => slug(p.kode) === kodeAwal && bisaStudio(wpc, p));
  const pilihan = { panel: cari_("wpc-wall-panel", awal ? awal.kode : "WP 23 B"), kiri: cari_("uv-board", "UB 04"), plint: cari_("plint-lantai", "MPL 104") };
  const opsi = { kombinasi: true, tv: true, dekorasi: true };
  let adegan, bagianAktif = BAGIAN[0];

  const layar = el("div", { class: "studio-layar" }, el("p", {}, "Menyiapkan studio 3D…"));
  const info_ = el("div", { class: "studio-info" }), isiPilihan = el("div");
  const tombol = (teks, aktif, klik) => {
    const b = el("button", { type: "button" }, teks);
    if (aktif !== null) b.setAttribute("aria-pressed", String(aktif));
    b.onclick = () => klik(b);
    return b;
  };
  const tandai = (wadah, b) => [...wadah.querySelectorAll("button[aria-pressed]")].forEach(x => x.setAttribute("aria-pressed", String(x === b)));

  const keterangan = () => info_.replaceChildren(...BAGIAN.map(bg => {
    const s = pilihan[bg.id];
    if (!s || (bg.id === "kiri" && !opsi.kombinasi)) return null;
    return el("a", { class: "dipakai", href: `#/produk/${s.k.id}/${slug(s.p.kode)}` },
      el("small", {}, bg.nama), el("strong", {}, s.p.kode), el("span", {}, s.p.nama));
  }).filter(Boolean));
  const pakai = () => { keterangan(); adegan?.pasang(); };

  const tampilkanPilihan = () => {
    const bg = bagianAktif;
    const kelompok = el("div");
    isiPilihan.replaceChildren(kelompok);
    if (bg.polos) kelompok.append(el("div", { class: "saklar" }, tombol(bg.polos, !pilihan[bg.id], b => { pilihan[bg.id] = null; tandai(isiPilihan, b); pakai(); })));
    bg.kategori.forEach(idKat => {
      const k = data.kategori.find(x => x.id === idKat);
      const grup = bg.id === "panel" ? ["200", "B", "C"].map(t => [`Tipe ${t}`, k.produk.filter(p => bisaStudio(k, p) && tipeStudio(p.kode) === t)]) : [[k.nama, k.produk]];
      grup.forEach(([judul, produk]) => {
        const kotak = el("div", { class: "contoh-warna" }), h = el("h4", {}, judul);
        kelompok.append(h, kotak);
        Promise.all(produk.map(p => cariFoto(fotoStudio(k, p)).then(foto => ({ p, foto })))).then(hasil => {
          const ada = hasil.filter(x => x.foto);
          if (!ada.length) return kotak.replaceWith(el("p", { class: "redup kecil" }, "Foto menyusul"));
          kotak.append(...ada.map(({ p, foto }) => {
            const b = tombol([el("img", { src: foto, alt: "" }), el("span", {}, p.kode.replace(/^(WP|WPB|UB|MPL) /, ""))],
              pilihan[bg.id]?.p === p, b => { pilihan[bg.id] = { k, p, foto }; tandai(isiPilihan, b); pakai(); });
            b.title = `${p.kode} · ${p.nama}`;
            return b;
          }));
        });
      });
    });
  };

  const tabBagian = el("div", { class: "saklar" }, BAGIAN.map(bg => tombol(bg.nama, bg === bagianAktif, b => { bagianAktif = bg; tandai(tabBagian, b); tampilkanPilihan(); })));
  const model = el("div", { class: "saklar" }, [["Kombinasi", true], ["Panel penuh", false]].map(([n, v]) => tombol(n, v === opsi.kombinasi, b => { opsi.kombinasi = v; tandai(model, b); pakai(); })));
  const saklar = (nama, kunci) => tombol(nama, opsi[kunci], b => { opsi[kunci] = !opsi[kunci]; b.setAttribute("aria-pressed", String(opsi[kunci])); adegan?.pasang(); });
  const aksi = el("div", { class: "saklar" },
    tombol("Tampak depan", null, () => adegan?.lihat(false)), tombol("Lihat dekat", null, () => adegan?.lihat(true)),
    saklar("TV", "tv"), saklar("Dekorasi", "dekorasi"),
    tombol("Simpan gambar", null, () => adegan?.simpan(pilihan.panel.p)));

  Promise.all(["", "/examples/jsm/controls/OrbitControls.js"].map(x => import(`https://cdn.jsdelivr.net/npm/three@0.170.0${x}/+esm`)))
    .then(([T, { OrbitControls }]) => {
      if (!layar.isConnected) return;
      adegan = buatAdegan(T, OrbitControls, layar, () => ({ pilihan, opsi }));
      adegan.pasang();
    }).catch(e => { console.error(e); layar.replaceChildren(el("p", {}, "Studio 3D tidak bisa dibuka di perangkat ini.")); });
  tampilkanPilihan();
  keterangan();

  return [el("section", { class: "wadah" }, el("h2", {}, "Studio 3D"),
    el("p", { class: "redup" }, "Coba produk di ruangan. Geser untuk memutar, cubit atau scroll untuk memperbesar."),
    el("div", { class: "studio" }, el("div", {}, layar, aksi, info_), el("div", { class: "studio-atur" }, el("h4", {}, "Model dinding"), model, el("h4", {}, "Pilih produk"), tabBagian, isiPilihan)),
    el("p", { class: "redup kecil" }, "Simulasi: warna dan serat diambil dari foto katalog, bisa berbeda dengan produk asli."))];
}

function buatAdegan(T, OrbitControls, layar, keadaan) {
  const L = 3.6, D = 2.6, BATAS = -.2; // lebar dinding, kedalaman lantai, batas marmer-panel (m)
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(2); // 2x supaya garis rusuk yang rapat tidak bergelombang
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  layar.replaceChildren(renderer.domElement);
  const scene = new T.Scene();
  scene.background = new T.Color("#6f675d");
  const kamera = new T.PerspectiveCamera(34, 1, .05, 30);
  const kontrol = new OrbitControls(kamera, renderer.domElement);
  kontrol.enablePan = false;
  const lampu = new T.DirectionalLight("#fff1dc", 1.5);
  lampu.position.set(.6, 4, 2.6);
  lampu.castShadow = true;
  lampu.shadow.mapSize.set(2048, 2048);
  Object.assign(lampu.shadow.camera, { left: -3, right: 3, top: 3.5, bottom: -3, near: .5, far: 9 });
  lampu.shadow.bias = -.0005;
  lampu.shadow.normalBias = .01;
  scene.add(new T.AmbientLight("#fff6ea", 1.9), lampu);
  const gambarUlang = () => renderer.render(scene, kamera);
  kontrol.addEventListener("change", gambarUlang);

  const bahan = warna => new T.MeshLambertMaterial({ color: warna });
  const nyala = warna => new T.MeshBasicMaterial({ color: warna });
  const M = { cat: bahan("#b8ada0"), plafon: bahan("#e6ded3"), kayu: bahan("#a58a6d"), kabinet: bahan("#877d73"), atas: bahan("#655e57"),
    celah: bahan("#4a443f"), tv: nyala("#0d0e0d"), bingkai: bahan("#2b2b2b"), keramik: bahan("#c4beb4"), buku: bahan("#e4ded4"),
    daun: bahan("#3f5f34"), batang: bahan("#6b5a3a"), pampas: bahan("#c5a87c"), karpet: bahan("#d8d0c3"), sambungan: bahan("#8d877f"),
    led: nyala("#fff0c9"), downlight: nyala("#fffaf0") };

  const simpanan = {}, muat = new T.TextureLoader();
  const atur = (t, cermin) => Object.assign(t, { colorSpace: T.SRGBColorSpace, anisotropy: 8,
    wrapS: cermin ? T.MirroredRepeatWrapping : T.RepeatWrapping, wrapT: cermin ? T.MirroredRepeatWrapping : T.RepeatWrapping });
  const tekstur = (url, cermin) => simpanan[url] ||= atur(muat.load(url, gambarUlang), cermin);

  // lantai parket digambar sendiri
  const parket = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 512;
    const g = c.getContext("2d");
    for (let i = 0; i < 8; i++) for (let j = -1; j < 3; j++) {
      const y = j * 256 + (i * 97) % 256, n = (i * 7 + j * 13 + 20) % 9;
      g.fillStyle = `rgb(${172 + n * 3},${145 + n * 3},${114 + n * 2})`;
      g.fillRect(i * 64, y, 63, 255);
    }
    const t = atur(new T.CanvasTexture(c)); t.repeat.set(3, 2);
    return new T.MeshLambertMaterial({ map: t });
  })();

  let isi = new T.Group(), H = 2.9, pertama = true;
  const benda = (geo, m, x, y, z, induk = isi) => {
    const b = new T.Mesh(geo, m); b.position.set(x, y, z);
    b.castShadow = b.receiveShadow = !m.isMeshBasicMaterial;
    induk.add(b); return b;
  };
  const kotak = (w, h, d, m, x, y, z) => benda(new T.BoxGeometry(w, h, d), m, x, y, z);
  const bidang = (w, h, m, x, y, z) => benda(new T.PlaneGeometry(w, h), m, x, y, z);

  // panel rusuk selebar "lebar", mulai dari x0, sesuai gambar struktur
  function panel(x0, lebar, profil, map) {
    const g = garisProfil(profil, lebar), pos = [], uv = [], warna = [];
    let u = 0;
    for (let i = 1; i < g.length; i++) {
      const [x1, z1, t1] = g[i - 1], [x2, z2, t2] = g[i];
      const u2 = u + Math.hypot(x2 - x1, z2 - z1) / (profil.rusuk / 1000);
      const geser = Math.floor((i - 1) / 6) * .37; // serat tiap rusuk tidak berulang sama
      for (const [x, z, t, uu, y] of [[x1, z1, t1, u, 0], [x2, z2, t2, u2, 0], [x2, z2, t2, u2, H], [x1, z1, t1, u, 0], [x2, z2, t2, u2, H], [x1, z1, t1, u, H]]) {
        pos.push(x, y, z); uv.push(uu, y / .8 + geser);
        const c = new T.Color().setRGB(t, t, t, T.SRGBColorSpace); warna.push(c.r, c.g, c.b);
      }
      u = u2;
    }
    const geo = new T.BufferGeometry();
    [["position", pos, 3], ["uv", uv, 2], ["color", warna, 3]].forEach(([n, a, s]) => geo.setAttribute(n, new T.Float32BufferAttribute(a, s)));
    geo.computeVertexNormals();
    benda(geo, new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide }), x0, 0, 0);
  }

  // lembaran UV marmer / wall panel board dengan ukuran asli dan garis sambungan
  function lembaran(x0, lebar, s) {
    const angka = n => parseFloat(String(s.p.spesifikasi[n]).replace(",", ".")) / 100;
    const w = angka("Lebar") || 1.22, h = angka("Panjang") || H;
    const t = tekstur(s.foto).clone(); atur(t);
    t.repeat.set(lebar / w, H / h);
    // foto asli dimuat belakangan; salinan tekstur diperbarui setelah gambarnya ada
    const m = new T.MeshLambertMaterial({ map: t });
    cariFoto([s.foto]).then(() => { t.needsUpdate = true; setTimeout(gambarUlang, 50); });
    bidang(lebar, H, m, x0 + lebar / 2, H / 2, .004);
    for (let x = w; x < lebar - .01; x += w) bidang(.004, H, M.sambungan, x0 + x, H / 2, .006);
    for (let y = h; y < H - .01; y += h) bidang(lebar, .004, M.sambungan, x0 + lebar / 2, y, .006);
  }

  function dekorasi() {
    const vas = (profil, x, y, z) => benda(new T.LatheGeometry(profil.map(([r, t]) => new T.Vector2(r, t)), 32), M.keramik, x, y, z);
    const atas = .62, z = .28;
    vas([[0, 0], [.09, 0], [.095, .05], [.09, .23], [.05, .29], [.045, .34], [0, .34]], -1.45, atas, z);
    vas([[0, 0], [.08, 0], [.14, .08], [.135, .16], [.05, .25], [.045, .29], [0, .29]], 1.38, atas, z);
    const daunGeo = new T.SphereGeometry(.045, 10, 8);
    for (let i = 0; i < 26; i++) {
      const sisi = i % 2 ? 1 : -1, tinggi = atas + .42 + (i % 13) * .028, cabang = [-.09, 0, .1][i % 3];
      const d = benda(daunGeo, M.daun, -1.45 + cabang + sisi * .045, tinggi, z + (i % 3 - 1) * .03);
      d.scale.set(1, .5, .2); d.rotation.z = sisi * .6;
    }
    [-.09, 0, .1].forEach(dx => { const b = benda(new T.CylinderGeometry(.005, .005, .5), M.batang, -1.45 + dx / 2, atas + .52, z); b.rotation.z = -dx * 2; });
    for (let i = 0; i < 17; i++) {
      const a = (i - 8) * .09, p = .3 + (i % 4) * .045;
      const b = benda(new T.ConeGeometry(.022, .2, 6), M.pampas, 1.38 - Math.sin(a) * p, atas + .25 + Math.cos(a) * p, z + (i % 5 - 2) * .02);
      b.rotation.z = a;
      const c = benda(new T.CylinderGeometry(.003, .003, p), M.pampas, 1.38 - Math.sin(a) * p / 2, atas + .24 + Math.cos(a) * p / 2, z); c.rotation.z = a;
    }
    kotak(.4, .045, .28, M.buku, -.9, atas + .022, z);
    vas([[0, 0], [.07, 0], [.13, .07], [.12, .07], [.065, .015], [0, .015]], -.9, atas + .045, z);
  }

  function pasang() {
    const { pilihan, opsi } = keadaan(), wp = pilihan.panel;
    H = parseFloat(wp.p.spesifikasi.Panjang) / 100 || 2.9;
    scene.remove(isi);
    isi.traverse(o => { o.geometry?.dispose(); });
    isi = new T.Group();

    const alas = bidang(L + 1.6, D, parket, 0, 0, D / 2); alas.rotation.x = -Math.PI / 2;
    const langit = bidang(L + 1.6, D, M.plafon, 0, H, D / 2); langit.rotation.x = Math.PI / 2; langit.castShadow = false;
    [-1.35, -.45, .45, 1.35].forEach(x => { const d = benda(new T.CircleGeometry(.04, 24), M.downlight, x, H - .002, .4); d.rotation.x = Math.PI / 2; });
    kotak(.5, H, .3, M.cat, -L / 2 - .25, H / 2, .15);   // pilar kiri
    kotak(.5, H, .3, M.kayu, L / 2 + .25, H / 2, .15);   // pilar kanan

    const profil = PROFIL[tipeStudio(wp.p.kode)], serat = tekstur(wp.foto, true);
    if (opsi.kombinasi) {
      const lebarKiri = BATAS + L / 2;
      if (pilihan.kiri) lembaran(-L / 2, lebarKiri, pilihan.kiri);
      else bidang(lebarKiri, H, M.cat, -L / 2 + lebarKiri / 2, H / 2, .004);
      panel(BATAS, L / 2 - BATAS, profil, serat);
      kotak(.014, H, .012, M.led, BATAS - .007, H / 2, .012);
      // pendar lampu LED
      const c = document.createElement("canvas"); c.width = 64; c.height = 1;
      const g = c.getContext("2d"), grad = g.createLinearGradient(0, 0, 64, 0);
      grad.addColorStop(0, "rgba(255,214,140,0)"); grad.addColorStop(1, "rgba(255,214,140,.75)");
      g.fillStyle = grad; g.fillRect(0, 0, 64, 1);
      const pendar = new T.MeshBasicMaterial({ map: atur(new T.CanvasTexture(c)), transparent: true, depthWrite: false });
      bidang(.14, H, pendar, BATAS - .084, H / 2, .009);
    } else panel(-L / 2, L, profil, serat);

    if (pilihan.plint) {
      const t = tekstur(pilihan.plint.foto, true);
      const m = new T.MeshLambertMaterial({ map: t });
      kotak(L, .1, .012, m, 0, .05, profil.tinggi / 1000 + .006);
      [-1, 1].forEach(s => kotak(.5, .1, .012, m, s * (L / 2 + .25), .05, .306));
    }

    // kabinet gantung
    const lebarKab = L - .1;
    kotak(lebarKab, .36, .42, M.kabinet, 0, .39, .25);
    kotak(lebarKab, .035, .44, M.atas, 0, .6, .26);
    [-lebarKab / 6, lebarKab / 6].forEach(x => bidang(.008, .34, M.celah, x, .38, .462));
    bidang(lebarKab, .012, M.celah, 0, .568, .462);

    if (opsi.tv) {
      kotak(1.72, .98, .04, M.bingkai, 0, 1.46, .085);
      bidang(1.7, .96, M.tv, 0, 1.46, .106);
    }
    if (opsi.dekorasi) {
      dekorasi();
      const karpet = bidang(3.1, 1.1, M.karpet, 0, .006, 1.35); karpet.rotation.x = -Math.PI / 2;
    }
    scene.add(isi);
    if (pertama) { pertama = false; lihat(false); }
    gambarUlang();
  }

  function lihat(dekat) {
    if (dekat) {
      kontrol.target.set(1.25, 1.75, 0);
      kamera.position.set(1.75, 1.8, .42);
      Object.assign(kontrol, { minDistance: .25, maxDistance: 1.6, minAzimuthAngle: -1.2, maxAzimuthAngle: 1.2 });
    } else {
      // jarak disesuaikan agar seluruh dinding selalu terlihat
      const jarak = (L / 2 + .12) / (Math.tan(kamera.fov * Math.PI / 360) * kamera.aspect) + .3;
      kontrol.target.set(0, 1.4, 0);
      kamera.position.set(0, 1.45, Math.max(jarak, 5.2));
      Object.assign(kontrol, { minDistance: 1.5, maxDistance: 9, minAzimuthAngle: -.45, maxAzimuthAngle: .45 });
    }
    Object.assign(kontrol, { minPolarAngle: 1.2, maxPolarAngle: 1.68 });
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
