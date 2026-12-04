import {kapiSvgUret} from './kapi-svg.js';
import {yaz} from './birim.js';

function boyut(agac) {
  if (agac.tip === 'direnc') return [168, 76];
  const alt = agac.dallar.map(boyut);
  return agac.tip === 'seri'
    ? [alt.reduce((toplam, [w]) => toplam + w, 0), Math.max(...alt.map(([, h]) => h))]
    : [48 + Math.max(...alt.map(([w]) => w)), alt.reduce((toplam, [, h]) => toplam + h, 0)];
}

export function semaUret(soru) {
  if (soru.mantik) return soru.agac ? kapiSvgUret(soru.agac) : null;
  const dugumler = [];
  const ekle = (etiket, nitelikler, metin) => dugumler.push({etiket, nitelikler, metin});
  const cizgi = (x1, y1, x2, y2) => ekle('line', {x1, y1, x2, y2});
  const yazi = (x, y, metin) => ekle('text', {x, y}, metin);
  const daire = (cx, cy, r, sinif) => ekle('circle', {cx, cy, r, class: sinif});
  const tel = noktalar => ekle('polyline', {points: noktalar.map(nokta => nokta.join(',')).join(' ')});

  function bilesen(tip, x1, x2, y, etiket, yon = 1) {
    const x = (x1 + x2) / 2;
    const genislik = tip === 'kapasitor' ? 6 : tip === 'kaynak' ? 17 : 30;
    cizgi(x1, y, x - genislik, y);
    cizgi(x + genislik, y, x2, y);
    if (tip === 'kaynak') {
      daire(x, y, genislik, 'kaynak');
      yazi(x - 8 * yon, y + 4, '+');
      yazi(x + 8 * yon, y + 4, '−');
    } else if (tip === 'kapasitor') {
      cizgi(x - 6, y - 15, x - 6, y + 15);
      cizgi(x + 6, y - 15, x + 6, y + 15);
    } else {
      const noktalar = [[x - 30, y]];
      for (let adim = 0; adim < 6; adim++) noktalar.push([x - 25 + 10 * adim, y + (adim % 2 ? 8 : -8)]);
      noktalar.push([x + 30, y]);
      tel(noktalar);
    }
    yazi(x, y - 25, etiket);
  }

  function agaciCiz(agac, x, y) {
    const [w, h] = boyut(agac);
    if (agac.tip === 'direnc') {
      bilesen('direnc', x, x + w, y, `${agac.ad} · ${soru.gizle === 'R' ? '? Ω' : yaz(agac.deger, 'Ω')}`);
    } else if (agac.tip === 'seri') {
      let sol = x;
      for (const dal of agac.dallar) {
        agaciCiz(dal, sol, y);
        sol += boyut(dal)[0];
      }
    } else {
      let ust = y - h / 2;
      const merkezler = [];
      for (const dal of agac.dallar) {
        const [dw, dh] = boyut(dal);
        const cy = ust + dh / 2;
        const dx = x + (w - dw) / 2;
        cizgi(x + 14, cy, dx, cy);
        agaciCiz(dal, dx, cy);
        cizgi(dx + dw, cy, x + w - 14, cy);
        merkezler.push(cy);
        ust += dh;
      }
      for (const cx of [x + 14, x + w - 14]) {
        cizgi(cx, merkezler[0], cx, merkezler.at(-1));
        for (const cy of merkezler) daire(cx, cy, 3, 'dugum');
      }
      cizgi(x, y, x + 14, y);
      cizgi(x + w - 14, y, x + w, y);
      for (const cx of [x + 14, x + w - 14]) daire(cx, y, 3, 'dugum');
    }
  }

  const kaynak = (x1, x2, y, deger, yon, ad = '') =>
    bilesen('kaynak', x1, x2, y, ad + (deger === null ? '? V' : yaz(deger, 'V')), yon);
  const [w, h] = boyut(soru.agac);
  const x = 27;
  const y = 20 + h / 2;
  const alt = h + 60;
  if (soru.matris) {
    const sag = 363;
    const orta = 195;
    bilesen('direnc', x, orta, 58, `R1 · ${yaz(soru.r[0], 'Ω')}`);
    bilesen('direnc', orta, sag, 58, `R2 · ${yaz(soru.r[1], 'Ω')}`);
    tel([[x, 58], [x, 178]]);
    tel([[sag, 58], [sag, 178]]);
    kaynak(x, orta, 178, soru.v, 1, 'V1 · ');
    kaynak(orta, sag, 178, soru.v2, 1, 'V2 · ');
    cizgi(orta, 58, orta, 88);
    cizgi(orta, 148, orta, 178);
    tel([[orta, 88], [orta - 8, 93], [orta + 8, 103], [orta - 8, 113], [orta + 8, 123], [orta - 8, 133], [orta + 8, 143], [orta, 148]]);
    yazi(orta + 62, 122, `R3 · ${yaz(soru.r[2], 'Ω')}`);
    for (const cy of [58, 178]) daire(orta, cy, 3, 'dugum');
    return {genislik: 390, yukseklik: 212, aciklama: soru.metin, dugumler};
  }

  agaciCiz(soru.agac, x, y);
  const sag = x + w + (soru.kapasite ? 168 : 0);
  if (soru.kapasite) bilesen('kapasitor', x + w, sag, y, `C · ${yaz(soru.kapasite, 'F')}`);

  if (soru.kaynakYok) {
    daire(x, y, 4, 'uc');
    daire(sag, y, 4, 'uc');
  } else {
    cizgi(x, y, x, alt);
    cizgi(sag, y, sag, alt);
    if (soru.v2) {
      kaynak(x, x + w / 2, alt, soru.v, 1, 'V1 · ');
      kaynak(x + w / 2, sag, alt, soru.v2, -1, 'V2 · ');
    } else if (soru.kip === 'desarj') {
      cizgi(x, alt, sag, alt);
      yazi(x + (sag - x) * 0.75, y + 45, `Vc(0) = ${yaz(soru.v, 'V')}`);
    } else {
      kaynak(x, sag, alt, soru.gizle === 'V' ? null : soru.v, 1);
    }
    if (soru.tur === 'bolucu') {
      cizgi(x + w / 2, y, x + w / 2, y + 30);
      daire(x + w / 2, y, 3, 'dugum');
      daire(x + w / 2, y + 30, 4, 'uc');
      yazi(x + w / 2 + 38, y + 35, 'Vçıkış');
      daire(sag, y, 4, 'uc');
      yazi(sag - 30, y + 26, '0 V');
    }
  }
  return {genislik: sag + x, yukseklik: soru.kaynakYok ? h + 40 : alt + 32, aciklama: soru.metin, dugumler};
}
