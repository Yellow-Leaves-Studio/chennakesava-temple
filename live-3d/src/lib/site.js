export const base = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Address of a page in one language: link('visit', true) is /te/visit/ */
export const link = (page, te) => `${base}/${te ? 'te/' : ''}${page ? `${page}/` : ''}`;
export const langs = () => [{ params: { lang: undefined } }, { params: { lang: 'te' } }];
export const MAP = 'https://www.google.com/maps/search/?api=1&query=Sri+Lakshmi+Chennakesava+Swami+Devastanam+Markapur';
export const PHOTO = 'https://commons.wikimedia.org/wiki/File:Markapuram_lakshmi_Chenakesava_temple_mukadwaram.JPG';
export const NAV = [['visit', 'Visit', 'సందర్శన'], ['festivals', 'Festivals', 'పండుగలు'], ['history', 'History', 'చరిత్ర'], ['about', 'About', 'ఈ సైట్ గురించి']];
export const PAGES = ['', 'visit', 'festivals', 'festivals/brahmotsavam', 'history', 'about'];
/** Pages whose main text is not in Telugu yet. Their /te/ copy points search engines at the English one. */
export const ENGLISH_ONLY = [];
export const JYOTHY = 'https://www.andhrajyothy.com/2023/andhra-pradesh/prakasam/jayaho-chennakesava-1043208.html';
export const REEL = 'https://www.instagram.com/reel/DT9xnS_D460/';
export const ETV = 'https://www.etvbharat.com/te/spiritual/markapuram-chennakesava-swamy-brahmotsavam-garuda-seva-details-ten26040803555';
