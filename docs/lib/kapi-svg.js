import {kapiAdimlari, kapiAciklamasi} from './mantik.js';

const and = 'M0,-20 H20 A20,20 0 0 1 20,20 H0 Z';
const or = 'M0,-20 Q27,-22 43,0 Q27,22 0,20 Q15,0 0,-20 Z';
const xor = or + ' M-6,-20 Q9,0 -6,20';

export function kapiSvgUret(agac) {
  const dugumler = [];
  const ekle = (etiket, nitelikler, metin, cocuklar) => dugumler.push({etiket, nitelikler, metin, cocuklar});
  const tel = (...noktalar) => ekle('polyline', {points: noktalar.map(nokta => nokta.join(',')).join(' ')});
  const yazi = (x, y, metin) => ekle('text', {x, y}, metin);
  const adimlar = new Map(kapiAdimlari(agac).map(({dugum, ad, aciklama}) => [dugum, {ad, aciklama}]));
  const derinlik = dal => typeof dal === 'string' ? 0 : 1 + Math.max(...dal.dallar.map(derinlik));
  const genislik = derinlik(agac) * 92 + 112;
  let siradakiY = 36;

  function ciz(dal, x) {
    if (typeof dal === 'string') {
      const y = siradakiY;
      siradakiY += 76;
      yazi(16, y + 5, dal);
      return {x: 30, y};
    }

    const alt = dal.dallar.map(giris => ciz(giris, x - 92));
    const y = (alt[0].y + alt.at(-1).y) / 2;
    const not = dal.islem === 'NOT';
    const ters = not || ['NAND', 'NOR', 'XNOR'].includes(dal.islem);
    const ve = ['AND', 'NAND'].includes(dal.islem);
    const ozelVeya = ['XOR', 'XNOR'].includes(dal.islem);
    const sinir = not ? 32 : ve ? 40 : 43;
    alt.forEach((giris, i) => {
      const hedefY = not ? y : y + (i === 0 ? -11 : 11);
      const hedefX = x + (not || ve ? 0 : ozelVeya ? -1 : 5);
      const dirsek = x - 23;
      tel([giris.x, giris.y], [dirsek, giris.y], [dirsek, hedefY], [hedefX, hedefY]);
    });
    const {ad, aciklama} = adimlar.get(dal);
    const sekil = not ? 'M0,-19 L32,0 L0,19 Z' : ve ? and : ozelVeya ? xor : or;
    const cocuklar = [
      {etiket: 'title', nitelikler: {}, metin: `${ad} = ${aciklama}`},
      {etiket: 'path', nitelikler: {d: sekil}},
      {etiket: 'text', nitelikler: {x: 18, y: -25}, metin: ad === 'Q' ? dal.islem : `${ad} · ${dal.islem}`}
    ];
    if (ters) cocuklar.push({etiket: 'circle', nitelikler: {cx: sinir + 4, cy: 0, r: 4}});
    ekle('g', {transform: `translate(${x} ${y})`}, undefined, cocuklar);
    return {x: x + sinir + (ters ? 8 : 0), y};
  }

  const cikis = ciz(agac, genislik - 88);
  tel([cikis.x, cikis.y], [genislik - 27, cikis.y]);
  yazi(genislik - 14, cikis.y + 5, 'Q');
  return {genislik, yukseklik: siradakiY - 36, aciklama: `Q = ${kapiAciklamasi(agac)}`, dugumler};
}
