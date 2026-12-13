// Art districts: neighbourhoods where several museums and galleries are within walking distance.
// Each gets a "いま見られる展覧会" page (/districts/<id>/) built from the venues listed here.
export const DISTRICTS = [
  { id: 'roppongi', name: '六本木', area: 'kanto', lede: '森美術館・国立新美術館・サントリー美術館の「六本木アート・トライアングル」と、ピラミデビルやcomplex665に集まる現代アートのギャラリーを歩いて回れるエリアです。',
    venues: ['mori', 'nact', 'suntory', '2121', 'senoku-tokyo', 'ota-fine-arts', 'taro-nasu', 'yutaka-kikutake', 'hagiwara-projects', 'shugoarts', 'tomio-koyama', 'taka-ishii', 'perrotin-tokyo', 'sprout-curation', 'pace-tokyo', 'kaikai-kiki-gallery'] },
  { id: 'tennozu', name: '天王洲', area: 'kanto', lede: '倉庫を改装したTERRADA ART COMPLEXを中心に、現代アートのギャラリーが一か所に集まっています。一つの建物の中で何軒も見られるのが特徴です。',
    venues: ['what-museum', 'kotaro-nukaga', 'kosaku-kanechika', 'yukikomizutani', 'standing-pine', 'gallery-ug', 'goyo-gallery', 'mu-gallery', 'tokyo-international-gallery', 'maki-gallery', 'anomaly', 'tsca'] },
  { id: 'ueno', name: '上野・谷中', area: 'kanto', lede: '上野公園の中に国立の博物館・美術館が並び、少し歩くと谷中の現代アートギャラリーや弥生美術館もあります。大きな企画展が重なりやすいエリアです。',
    venues: ['tnm', 'nmwa', 'tobikan', 'ueno-mori', 'scai', 'yayoi-art'] },
  { id: 'ginza', name: '銀座・京橋・丸の内', area: 'kanto', lede: '東京駅から銀座にかけて、アーティゾン美術館や三菱一号館美術館などの美術館と、老舗画廊・企業ギャラリーが集まるエリアです。入場無料のギャラリーも多くあります。',
    venues: ['artizon', 'mimt', 'ejrcf', 'mitsui-memorial', 'shiseido-gallery', 'maison-hermes', 'nichido-garo', 'gallery-koyanagi', 'tokyo-gallery', 'panasonic-shiodome'] },
  { id: 'kiyosumi', name: '清澄白河', area: 'kanto', lede: '東京都現代美術館を中心に、周辺に現代アートのギャラリーが点在するエリアです。',
    venues: ['mot', 'kana-kawanishi', 'satoko-oe'] },
  { id: 'omotesando', name: '表参道・原宿・渋谷', area: 'kanto', lede: '根津美術館や太田記念美術館などの美術館と、ブランドが運営するスペース、現代アートのギャラリーが混ざり合うエリアです。',
    venues: ['nezu', 'ukiyoe-ota', 'watarium', 'spiral', 'espace-lv-tokyo', 'eukaryote', 'koen-dori-gallery', 'nanzuka'] },
  { id: 'ebisu', name: '恵比寿・代官山・広尾', area: 'kanto', lede: '東京都写真美術館と山種美術館を軸に、写真やアートブックに強いギャラリーが集まるエリアです。',
    venues: ['topmuseum', 'yamatane', 'mem', 'loko-gallery', 'tsite-garden-gallery'] },
  { id: 'kagurazaka', name: '神楽坂・早稲田', area: 'kanto', lede: '草間彌生美術館と、ミヅマアートギャラリーなど現代アートのギャラリーが点在するエリアです。',
    venues: ['kusama-museum', 'mizuma-art-gallery', 'maki-fine-arts', 'root-k-contemporary', 'waitingroom'] },
  { id: 'shinjuku', name: '新宿・初台', area: 'kanto', lede: '西新宿のSOMPO美術館と、初台の東京オペラシティ アートギャラリー・ICCを中心としたエリアです。',
    venues: ['sompo', 'operacity', 'icc', 'biscuit-gallery'] },
  { id: 'okazaki', name: '京都・岡崎', area: 'kansai', lede: '京都市京セラ美術館と京都国立近代美術館が向かい合い、周辺に現代アートのギャラリーがあるエリアです。',
    venues: ['kyotocity-kyocera', 'momak', 'mtk-contemporary-art', 'mori-yu'] },
  { id: 'nakanoshima', name: '大阪・中之島', area: 'kansai', lede: '大阪中之島美術館と国立国際美術館が隣り合い、肥後橋のギャラリーも歩いて行ける距離にあります。',
    venues: ['nakka', 'nmao', 'third-gallery-aya'] },
];

// The Saturday and Sunday of the week containing `today` (on Sunday, that same weekend).
export function weekend(today, addDays) {
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay();
  const sat = dow === 0 ? addDays(today, -1) : addDays(today, 6 - dow);
  return [sat, addDays(sat, 1)];
}
