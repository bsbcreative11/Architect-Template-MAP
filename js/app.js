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

function katalog(id) {
  const k = data.kategori.find(x => x.id === id);
  const grid = el("div", { class: "grid" });
  const isi = () => {
    const q = cari.toLowerCase();
    const hasil = (k ? [k] : data.kategori).flatMap(c => c.produk
      .filter(p => `${p.kode} ${p.nama} ${c.nama}`.toLowerCase().includes(q)).map(p => kartuProduk(c, p)));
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
  const semua = [`${dasar}.jpg`, ...[2, 3, 4].map(n => `${dasar}-${n}.jpg`)];
  const pilih = (src, tombol) => { utama.replaceChildren(gambar([src], "Foto menyusul")); [...strip.children].forEach(b => b.classList.toggle("aktif", b === tombol)); };
  semua.forEach((src, i) => {
    // thumbnail hanya muncul kalau file fotonya ada
    const img = el("img", { alt: `Foto ${i + 1}` });
    const b = el("button", { type: "button", hidden: "" }, el("span", { class: "gambar" }, img));
    b.onclick = () => pilih(src, b);
    img.onload = () => b.removeAttribute("hidden");
    img.src = src;
    strip.append(b);
  });
  pilih(semua[0], strip.firstChild);
  return el("div", {}, utama, strip);
}

function model3d(p, dasar) {
  const box = el("div", { class: "tiga-d" });
  const m = el("model-viewer", { src: `${dasar}.glb`, alt: p.kode, "camera-controls": "", "auto-rotate": "", "shadow-intensity": "1",
    exposure: "1.5", "touch-action": "pan-y", "min-camera-orbit": "auto 0deg 1%", "min-field-of-view": "10deg" });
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
    m.model.materials.forEach(x => { x.pbrMetallicRoughness.setMetallicFactor(0); x.pbrMetallicRoughness.setRoughnessFactor(0.7); });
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
  [["Foto", () => galeri(dasar)], ["Model 3D", () => model3d(p, dasar)], video && ["Video", () => youtube(video)]].filter(Boolean)
    .forEach(([nama, buat]) => tab.append(el("button", { type: "button", onclick: e => {
      [...tab.children].forEach(b => b.classList.toggle("aktif", b === e.currentTarget));
      panggung.replaceChildren(buat());
    } }, nama)));
  tab.firstChild.click();

  const spek = { Kode: p.kode, Kategori: k.nama, Penggunaan: k.area, ...p.spesifikasi };
  const blok = (judul, isi) => el("div", { class: "blok" }, el("h3", {}, judul), isi);
  const daftar = arr => arr.length && el("div", { class: "tag" }, arr.map(t => el("span", {}, t)));
  const contoh = bisaZoom(jpgPng(`${dasar}-tekstur`), "Tekstur menyusul", "tekstur");
  // gambar khusus per produk; kalau tidak ada, pakai gambar kategori
  const struktur = bisaZoom([...jpgPng(`${dasar}-struktur`), ...jpgPng(`assets/${k.id}/struktur`)], "Gambar struktur menyusul", "struktur");
  const lain = k.produk.filter(x => x !== p).slice(0, 4);

  return [el("section", { class: "wadah" },
    el("p", { class: "jejak" }, el("a", { href: "#/katalog" }, "Katalog"), " / ", el("a", { href: `#/kategori/${k.id}` }, k.nama), " / " + p.kode),
    el("div", { class: "detail" },
      el("div", {}, panggung, tab, el("div", { class: "berkas" }, blok("Tekstur", contoh), blok("Download", unduhan(dasar, slug(p.kode))))),
      el("div", {}, el("div", { class: "judul" }, merek(k), el("span", { class: "label" }, k.nama), el("h1", {}, p.nama), el("p", { class: "redup" }, p.kode)),
        blok("Deskripsi", el("p", {}, p.deskripsi || k.deskripsi)),
        blok("Spesifikasi", el("table", {}, el("tbody", {}, Object.entries(spek).map(([a, b]) => el("tr", {}, el("td", {}, a), el("td", {}, b)))))),
        blok("Gambar Struktur", struktur),
        k.keunggulan.length > 0 && blok("Keunggulan", daftar(k.keunggulan)),
        k.aplikasi.length > 0 && blok("Aplikasi", daftar(k.aplikasi)),
        el("div", { class: "blok" }, el("a", { class: "btn", target: "_blank", rel: "noopener", href: wa(info.cabang[0].wa, `Halo, saya ingin tanya produk ${p.kode} (${k.nama}).`) }, "Tanya via WhatsApp")))),
    lain.length > 0 && el("div", { class: "blok" }, el("h2", {}, "Produk Lainnya"), el("div", { class: "grid" }, lain.map(x => kartuProduk(k, x)))))];
}

function cabang() {
  return [el("section", { class: "wadah" }, el("h2", {}, "Cabang Kami"), el("div", { class: "grid" }, info.cabang.map(c =>
    el("div", { class: "kartu" }, el("span", { class: "isi" }, el("strong", {}, c.nama),
      el("p", { class: "redup" }, c.wa),
      el("div", { class: "tab" }, el("a", { class: "btn", href: wa(c.wa), target: "_blank" }, "WhatsApp"), el("a", { href: c.peta, target: "_blank" }, "Google Maps")))))))];
}

function rute() {
  const [hal = "", a, b] = location.hash.replace(/^#\//, "").split("/");
  const isi = hal === "katalog" ? katalog() : hal === "kategori" ? katalog(a) : hal === "produk" ? produk(a, b) : hal === "cabang" ? cabang() : beranda();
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
