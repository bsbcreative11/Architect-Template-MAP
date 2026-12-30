const $ = s => document.querySelector(s);
const el = (tag, attr = {}, ...anak) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) k.startsWith("on") ? (e[k] = v) : e.setAttribute(k, v);
  e.append(...anak.flat().filter(Boolean));
  return e;
};
// Nama file: "MAP WP 15 A" -> MAP-WP-15-A
const slug = kode => kode.trim().replace(/\s+/g, "-");
const wa = (no, pesan) => "https://wa.me/62" + no.replace(/^0/, "") + (pesan ? "?text=" + encodeURIComponent(pesan) : "");
const youtube = id => el("iframe", { src: "https://www.youtube-nocookie.com/embed/" + id, title: "Video", allowfullscreen: "" });
let data, info, cari = "";
const TAMPILKAN_STUDIO = false; // Studio 3D disembunyikan (menu juga "hidden" di index.html)

function gambar(sumber, teks, tag = "span", attr = {}) {
  const box = el(tag, { class: "gambar", ...attr }), img = el("img", { alt: teks, loading: "lazy" });
  const daftar = [...sumber];
  img.onerror = () => daftar.length ? (img.src = daftar.shift()) : box.replaceChildren(teks);
  img.src = daftar.shift();
  box.append(img);
  return box;
}
// Semua file satu produk ada di assets/id-kategori/KODE/
const folder = (k, p) => `assets/${k.id}/${slug(p.kode)}`;
// Awalan nama file: assets/id-kategori/KODE/KODE
const berkas = (k, p) => `${folder(k, p)}/${slug(p.kode)}`;
const jpgPng = dasar => [dasar + ".jpg", dasar + ".png"];

// Gambar yang bisa diperbesar saat diklik
function bisaZoom(sumber, teks, kelas) {
  const box = gambar(sumber, teks, "button", { type: "button", "aria-label": "Perbesar gambar" });
  box.classList.add(kelas);
  box.onclick = () => { const img = box.querySelector("img"); if (img) { $("#zoom img").src = img.src; $("#zoom").showModal(); } };
  return box;
}

// Tombol download hanya muncul kalau file-nya ada
function unduhan(dasar, nama) {
  const wadah = el("div", { class: "unduh" });
  [["Model 3D SketchUp (.skp)", [`${dasar}.skp`], "skp"],
   ["Model 3D (.glb)", [`${dasar}.glb`], "glb"],
   ["Tekstur", jpgPng(`${dasar}-tekstur`), "tekstur"]].forEach(([label, daftar, jenis]) => {
    const a = el("a", { class: "btn garis", hidden: "" }, "Download " + label);
    wadah.append(a);
    (async () => {
      for (const url of daftar) {
        const r = await fetch(url, { method: "HEAD", cache: "no-cache" }).catch(() => null);
        if (r && r.ok) { a.href = url; a.download = `${nama}${jenis === "tekstur" ? "-tekstur" : ""}.${url.split(".").pop()}`; a.removeAttribute("hidden"); return; }
      }
    })();
  });
  return wadah;
}

const merek = k => k.logo && el("img", { class: "merek", src: `assets/logo/${k.logo}.png`, alt: "Logo " + k.nama });

const kartuProduk = (k, p) => el("a", { class: "kartu", href: `#/produk/${k.id}/${slug(p.kode)}` },
  gambar([...jpgPng(berkas(k, p)), ...jpgPng(`${berkas(k, p)}-tekstur`)], p.kode),
  el("span", { class: "isi" }, el("strong", {}, p.kode), el("small", {}, p.nama)));

const kartuKategori = k => el("a", { class: "kartu", href: `#/kategori/${k.id}` },
  gambar([`assets/${k.id}/foto.jpg`, ...k.produk.slice(0, 3).map(p => `${berkas(k, p)}.jpg`)], k.nama),
  el("span", { class: "isi" }, el("strong", {}, k.nama), el("small", {}, `${k.area} • ${k.produk.length} produk`)));

const grupKategori = () => [...new Set(data.kategori.map(k => k.grup))].map(g => [g, data.kategori.filter(k => k.grup === g)]);

function beranda() {
  const total = data.kategori.reduce((n, k) => n + k.produk.length, 0);
  const angka = [[total, "Varian produk"], [data.kategori.length, "Kategori"], [info.cabang.length, "Cabang"]];
  const h1 = el("h1", {}, "Material ", el("em", {}, "interior & eksterior"), " untuk ruang yang lebih baik");
  return [
    el("section", { class: "hero" }, el("div", { class: "wadah" }, h1,
      el("p", {}, info.slogan),
      el("div", { class: "aksi" }, el("a", { class: "btn", href: "#/katalog" }, "Lihat Katalog"), el("a", { class: "btn garis", href: "#/cabang" }, "Hubungi Cabang")),
      el("div", { class: "angka" }, angka.map(([n, t]) => el("div", {}, el("b", {}, String(n)), el("span", {}, t)))))),
    el("section", { class: "wadah" }, el("h2", {}, "Kategori Produk"), grupKategori().map(([g, daftar]) =>
      el("div", { class: "grup" }, el("h3", {}, g), el("div", { class: "grid" }, daftar.map(kartuKategori))))),
    info.video_profil && el("section", { class: "wadah" }, youtube(info.video_profil)),
  ];
}

// Di halaman kategori, produk dikelompokkan menurut ukuran
const namaTipe = daftar => {
  const tipe = new Set(daftar.map(p => {
    const huruf = p.kode.match(/ ([A-Z])$/), angka = p.kode.match(/ (\d{3,4})$/);
    return huruf ? huruf[1] : angka ? String(Math.floor(angka[1] / 100) * 100) : "";
  }));
  const [t] = tipe;
  return tipe.size === 1 && t ? `Tipe ${t}` : "";
};
const perUkuran = (k, produk) => {
  const grup = new Map();
  produk.forEach(p => {
    const kunci = JSON.stringify(p.spesifikasi || {});
    grup.set(kunci, [...(grup.get(kunci) || []), p]);
  });
  return [...grup.values()].map(daftar => {
    const ukuran = Object.entries(daftar[0].spesifikasi || {}).map(([a, b]) => `${a} ${b}`).join(" \u00b7 ");
    const tipe = namaTipe(daftar);
    return el("div", { class: "kelompok" },
      el("div", { class: "judul-kelompok" }, tipe && el("h3", {}, tipe), el("span", { class: "redup" }, ukuran)),
      el("div", { class: "grid" }, daftar.map(p => kartuProduk(k, p))));
  });
};

function katalog(id) {
  const k = data.kategori.find(x => x.id === id);
  const bertipe = k && new Set(k.produk.map(p => JSON.stringify(p.spesifikasi || {}))).size > 1;
  const grid = el("div", { class: bertipe ? "" : "grid" });
  const cocok = (c, p) => `${p.kode} ${p.nama} ${c.nama}`.toLowerCase().includes(cari.toLowerCase());
  const isi = () => {
    const hasil = bertipe ? perUkuran(k, k.produk.filter(p => cocok(k, p)))
      : (k ? [k] : data.kategori).flatMap(c => c.produk.filter(p => cocok(c, p)).map(p => kartuProduk(c, p)));
    grid.replaceChildren(...(hasil.length ? hasil : [el("p", {}, "Produk tidak ditemukan.")]));
  };
  const input = el("input", { type: "search", placeholder: "Cari kode atau warna…", "aria-label": "Cari produk", value: cari, oninput: e => { cari = e.target.value; isi(); } });
  const pilih = el("select", { "aria-label": "Kategori", onchange: e => location.hash = e.target.value ? `#/kategori/${e.target.value}` : "#/katalog" },
    el("option", { value: "" }, "Semua kategori"), grupKategori().map(([g, daftar]) => el("optgroup", { label: g }, daftar.map(c => el("option", { value: c.id }, c.nama)))));
  pilih.value = k ? k.id : "";
  isi();
  return [el("section", { class: "wadah" }, k && merek(k), el("h2", {}, k ? k.nama : "Katalog Produk"),
    k && el("p", { class: "redup" }, k.deskripsi), el("div", { class: "alat" }, input, pilih), grid)];
}

function galeri(dasar) {
  const utama = el("div"), strip = el("div", { class: "thumb" });
  const semua = [dasar, ...[2, 3, 4].map(n => `${dasar}-${n}`)];
  const pilih = (src, tombol) => { utama.replaceChildren(gambar(jpgPng(src), "Foto menyusul")); [...strip.children].forEach(b => b.classList.toggle("aktif", b === tombol)); };
  semua.forEach((src, i) => {
    // thumbnail hanya muncul kalau file fotonya ada
    const img = el("img", { alt: `Foto ${i + 1}` });
    const b = el("button", { type: "button", hidden: "" }, el("span", { class: "gambar" }, img));
    b.onclick = () => pilih(src, b);
    img.onload = () => b.removeAttribute("hidden");
    img.onerror = () => { img.onerror = null; img.src = `${src}.png`; };
    img.src = `${src}.jpg`;
    strip.append(b);
  });
  pilih(semua[0], strip.firstChild);
  return el("div", {}, utama, strip);
}

function model3d(p, dasar) {
  const box = el("div", { class: "tiga-d" });
  const m = el("model-viewer", { src: `${dasar}.glb`, alt: p.kode, "camera-controls": "", "auto-rotate": "", "shadow-intensity": "1",
    exposure: "1", "touch-action": "pan-y", "min-camera-orbit": "auto 0deg 1%", "min-field-of-view": "10deg" });
  const sudut = el("div", { class: "sudut" });
  // Panel panjang terlihat tipis kalau ditampilkan utuh, jadi awalnya didekatkan ke ujung profil
  const lihat = (dekat, tombol) => {
    const c = m.getBoundingBoxCenter(), d = m.getDimensions();
    const [kecil, sedang, panjang] = [d.x, d.y, d.z].sort((a, b) => a - b);
    const ramping = panjang > sedang * 4 && d.y === panjang;
    m.cameraTarget = dekat && ramping ? `${c.x}m ${c.y - d.y / 2 + sedang}m ${c.z}m` : `${c.x}m ${c.y}m ${c.z}m`;
    m.cameraOrbit = dekat && ramping ? `25deg 125deg ${sedang * 5}m` : "25deg 75deg 105%";
    m.fieldOfView = "30deg";
    [...sudut.children].forEach(b => b.classList.toggle("aktif", b === tombol));
  };
  [["Detail", true], ["Utuh", false]].forEach(([nama, dekat]) =>
    sudut.append(el("button", { type: "button", onclick: e => lihat(dekat, e.currentTarget) }, nama)));
  m.addEventListener("load", () => {
    // hasil export SketchUp terlalu "metalik" sehingga warnanya gelap
    m.model.materials.forEach(x => { x.pbrMetallicRoughness.setMetallicFactor(1); x.pbrMetallicRoughness.setRoughnessFactor(1); });
    box.append(sudut);
    lihat(true, sudut.firstChild);
    m.jumpCameraToGoal();
  });
  m.addEventListener("error", () => box.replaceChildren(el("div", { class: "gambar" }, "Model 3D menyusul")));
  box.append(m);
  return box;
}

function produk(id, kode) {
  const k = data.kategori.find(x => x.id === id), p = k && k.produk.find(x => slug(x.kode) === kode);
  if (!p) return katalog();
  const panggung = el("div", { class: "panggung" }), tab = el("div", { class: "tab" });
  const video = p.video || k.video, dasar = berkas(k, p);
  [["Foto", () => galeri(dasar)], !k.hanyaFoto && ["Model 3D", () => model3d(p, dasar)], video && ["Video", () => youtube(video)]].filter(Boolean)
    .forEach(([nama, buat]) => tab.append(el("button", { type: "button", onclick: e => {
      [...tab.children].forEach(b => b.classList.toggle("aktif", b === e.currentTarget));
      panggung.replaceChildren(buat());
    } }, nama)));
  tab.firstChild.click();
  tab.hidden = tab.children.length < 2;

  const spek = { Kode: p.kode, Kategori: k.nama, Penggunaan: k.area, ...p.spesifikasi };
  const blok = (judul, isi) => el("div", { class: "blok" }, el("h3", {}, judul), isi);
  const daftar = arr => arr.length && el("div", { class: "tag" }, arr.map(t => el("span", {}, t)));
  const contoh = !k.hanyaFoto && bisaZoom(jpgPng(`${dasar}-tekstur`), "Tekstur menyusul", "tekstur");
  // gambar khusus per produk; kalau tidak ada, pakai gambar kategori
  const struktur = bisaZoom([...jpgPng(`${dasar}-struktur`), ...jpgPng(`assets/${k.id}/struktur`)], "Gambar struktur menyusul", "struktur");
  const lain = k.produk.filter(x => x !== p).slice(0, 4);

  return [el("section", { class: "wadah" },
    el("p", { class: "jejak" }, el("a", { href: "#/katalog" }, "Katalog"), " / ", el("a", { href: `#/kategori/${k.id}` }, k.nama), " / " + p.kode),
    el("div", { class: "detail" },
      el("div", {}, panggung, tab, !k.hanyaFoto && el("div", { class: "berkas" }, blok("Tekstur", contoh), blok("Download", unduhan(dasar, slug(p.kode))))),
      el("div", {}, el("div", { class: "judul" }, merek(k), el("span", { class: "label" }, k.nama), el("h1", {}, p.nama), el("p", { class: "redup" }, p.kode)),
        TAMPILKAN_STUDIO && bisaStudio(k, p) && el("div", { class: "blok" }, el("a", { class: "btn garis", href: `#/studio/${slug(p.kode)}` }, "Lihat terpasang di Studio 3D")),
        blok("Deskripsi", el("p", {}, p.deskripsi || k.deskripsi)),
        blok("Spesifikasi", el("table", {}, el("tbody", {}, Object.entries(spek).map(([a, b]) => el("tr", {}, el("td", {}, a), el("td", {}, b)))))),
        blok("Gambar Struktur", struktur),
        k.keunggulan.length > 0 && blok("Keunggulan", daftar(k.keunggulan)),
        k.aplikasi.length > 0 && blok("Aplikasi", daftar(k.aplikasi)),
        el("div", { class: "blok" }, el("a", { class: "btn", target: "_blank", rel: "noopener", href: wa(info.cabang[0].wa, `Halo, saya ingin tanya produk ${p.kode} (${k.nama}).`) }, "Tanya via WhatsApp")))),
    lain.length > 0 && el("div", { class: "blok" }, el("h2", {}, "Produk Lainnya"), el("div", { class: "grid" }, lain.map(x => kartuProduk(k, x)))))];
}

// Peta Indonesia: titik = (lon-94)*20, (7-lat)*20 (sama dengan data/peta.json)
let peta;
const NS = "http://www.w3.org/2000/svg";
const svg = (tag, attr = {}, ...anak) => {
  const n = document.createElementNS(NS, tag);
  Object.entries(attr).forEach(([a, b]) => n.setAttribute(a, b));
  n.append(...anak);
  return n;
};
const titik = c => [(c.lon - 94) * 20, (7 - c.lat) * 20];
const SEMUA = [0, 0, 950, 370], JABAR = [228, 249, 76, 36];
// posisi tulisan nama agar tidak saling menimpa: [x, y, rata]
const LABEL = { Bekasi: [-13, -18, "end"], Jonggol: [13, -8, "start"], Bandung: [0, 18, "middle"], Cirebon: [0, -38, "middle"] };

// popup Google Maps; peta baru dimuat saat popup dibuka
function bukaPeta(c) {
  const d = el("dialog", { class: "popup-peta", "aria-label": `Peta cabang ${c.nama}` });
  const tutup = el("button", { type: "button", class: "tutup", "aria-label": "Tutup" }, "\u00d7");
  tutup.onclick = () => d.close();
  d.append(el("div", { class: "kepala" }, el("strong", {}, `Cabang ${c.nama}`), tutup),
    el("iframe", { src: c.embed, title: `Google Maps ${c.nama}`, allowfullscreen: "", referrerpolicy: "strict-origin-when-cross-origin" }),
    el("div", { class: "aksi" }, el("a", { class: "btn", href: wa(c.wa), target: "_blank", rel: "noopener" }, "WhatsApp"),
      el("a", { href: c.peta, target: "_blank", rel: "noopener" }, "Petunjuk arah di Google Maps")));
  const hapus = () => d.remove();
  d.addEventListener("close", hapus);
  d.addEventListener("click", e => e.target === d && d.close());
  addEventListener("hashchange", () => d.close(), { once: true });
  document.body.append(d);
  d.showModal();
}
const tombolPeta = c => {
  const b = el("button", { type: "button", class: "tautan" }, "Lihat peta");
  b.onclick = () => bukaPeta(c);
  return b;
};

function cabang() {
  const diJabar = c => c.lon > 106 && c.lon < 109 && c.lat < -5.8;
  const peTa = svg("svg", { viewBox: SEMUA.join(" "), role: "img", "aria-label": "Peta lokasi cabang di Indonesia" });
  const darat = svg("path", { class: "darat" });
  (peta ||= fetch("data/peta.json").then(r => r.json())).then(p => darat.setAttribute("d", p.d));
  peTa.append(darat);
  const info_ = el("div", { class: "peta-info", "aria-live": "polite" });
  let vb = SEMUA, aktif, anim;

  const pin = (nama, [x, y], [lx, ly, rata], klik) => {
    const g = svg("g", { class: "pin", tabindex: 0, role: "button", "aria-label": nama },
      svg("circle", { class: "sentuh", cy: -12, r: 14 }),
      svg("path", { d: "M0 0C-3-7-10-11-10-18a10 10 0 1 1 20 0C10-11 3-7 0 0Z" }),
      svg("circle", { class: "lubang", cy: -18, r: 3.5 }),
      svg("text", { x: lx, y: ly, "text-anchor": rata }, nama));
    g.addEventListener("click", klik);
    g.addEventListener("keydown", e => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), klik()));
    peTa.append(g);
    return { g, x, y };
  };

  const pins = info.cabang.map(c => ({ c, ...pin(c.nama, titik(c), LABEL[c.nama] || [13, -14, "start"], () => pilih(c)) }));
  const jabar = info.cabang.filter(diJabar);
  const grup = pin(`Jawa Barat (${jabar.length})`, [261, 271], [0, 18, "middle"], () => lihat(JABAR));

  // pin & tulisan tetap seukuran sama di layar walau peta diperbesar
  const susun = () => {
    const lebar = peTa.clientWidth || 800, s = vb[2] / lebar, dekat = vb[2] < 300;
    const taruh = (p, tampil) => {
      p.g.style.display = tampil ? "" : "none";
      p.g.setAttribute("transform", `translate(${p.x} ${p.y}) scale(${s})`);
    };
    peTa.setAttribute("viewBox", vb.join(" "));
    peTa.classList.toggle("diperbesar", dekat);
    petunjuk.hidden = !dekat;
    pins.forEach(p => taruh(p, dekat ? diJabar(p.c) : !diJabar(p.c)));
    taruh(grup, !dekat);
  };
  const petunjuk = el("p", { class: "petunjuk" }, "Ketuk area kosong di peta untuk kembali");
  petunjuk.hidden = true;
  peTa.addEventListener("click", e => !e.target.closest(".pin") && vb[2] < 300 && lihat(SEMUA));
  const lihat = tujuan => {
    cancelAnimationFrame(anim);
    const awal = vb, mulai = performance.now();
    const gerak = t => {
      const k = Math.max(0, Math.min(1, (t - mulai) / 500)), e = k * (2 - k);
      vb = awal.map((v, i) => v + (tujuan[i] - v) * e);
      susun();
      if (k < 1) anim = requestAnimationFrame(gerak);
    };
    anim = requestAnimationFrame(gerak);
    tombol.forEach(([b, v]) => b.classList.toggle("aktif", v === tujuan));
  };
  const pilih = c => {
    aktif = c;
    pins.forEach(p => p.g.classList.toggle("dipilih", p.c === c));
    kartu.forEach(([k, x]) => k.classList.toggle("dipilih", x === c));
    info_.replaceChildren(el("div", {}, el("strong", {}, c.nama), el("p", { class: "redup" }, c.wa)),
      el("div", { class: "aksi" }, el("a", { class: "btn", href: wa(c.wa), target: "_blank", rel: "noopener" }, "WhatsApp"),
        tombolPeta(c)));
    lihat(diJabar(c) ? JABAR : SEMUA);
    bukaPeta(c);
  };

  const tombol = [["Indonesia", SEMUA], ["Jawa Barat", JABAR]].map(([n, v]) => {
    const b = el("button", { type: "button" }, n);
    b.onclick = () => lihat(v);
    return [b, v];
  });
  tombol[0][0].classList.add("aktif");
  info_.append(el("p", { class: "redup" }, "Ketuk pin atau nama cabang untuk melihat kontak dan lokasi."));

  const kartu = info.cabang.map(c => {
    const b = el("button", { type: "button", class: "cabang-item" }, el("strong", {}, c.nama), el("span", { class: "redup" }, c.wa));
    b.onclick = () => pilih(c);
    return [b, c];
  });

  new ResizeObserver(susun).observe(peTa);
  return [el("section", { class: "wadah" }, el("h2", {}, "Cabang Kami"),
    el("div", { class: "peta" }, el("div", { class: "sudut-peta" }, tombol.map(t => t[0])), peTa, petunjuk, info_),
    el("div", { class: "cabang-daftar" }, kartu.map(k => k[0])))];
}

function rute() {
  const [hal = "", a, b] = location.hash.replace(/^#\//, "").split("/");
  const isi = hal === "katalog" ? katalog() : hal === "kategori" ? katalog(a) : hal === "produk" ? produk(a, b) : hal === "studio" ? studio(a) : hal === "cabang" ? cabang() : beranda();
  $("#app").replaceChildren(...isi.filter(Boolean));
  document.querySelectorAll("nav a").forEach(n => n.classList.toggle("aktif", n.hash === (["kategori", "produk"].includes(hal) ? "#/katalog" : "#/" + hal)));
  scrollTo(0, 0);
}

Promise.all(["data/produk.json", "data/info.json"].map(u => fetch(u, { cache: "no-cache" }).then(r => r.json()))).then(([d, i]) => {
  data = d; info = i;
  $("#slogan").textContent = i.slogan;
  Object.entries(i.sosial).forEach(([n, u]) => $("#sosial").append(el("a", { href: u, target: "_blank" }, n)));
  $("#wa-melayang").href = wa(i.cabang[0].wa);
  $("#zoom button").onclick = () => $("#zoom").close();
  addEventListener("hashchange", rute);
  rute();
});
