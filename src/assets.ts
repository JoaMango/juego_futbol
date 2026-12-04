import davoUrl from '../sprites/equipos/412/412_davoo.png';
import laCobraUrl from '../sprites/equipos/412/412_la_cobra.png';
import teoUrl from '../sprites/equipos/412/412_teo.png';
import agusnetaUrl from '../sprites/equipos/412/412_agusneta.png';
import benitosdrUrl from '../sprites/equipos/412/412_benitosdr.png';
import cokerUrl from '../sprites/equipos/TG/tg_coker.png';
import gonchoUrl from '../sprites/equipos/TG/tg_goncho.png';
import duendeUrl from '../sprites/equipos/TG/tg_duende.png';
import zekoUrl from '../sprites/equipos/TG/tg_zeko.png';
import joacoLopezUrl from '../sprites/equipos/TG/tg_JoacoLopez.png';
import coscuUrl from '../sprites/equipos/CA/ca_coscu.png';
import momoUrl from '../sprites/equipos/CA/ca_momo.png';
import grafoUrl from '../sprites/equipos/CA/ca_grafo.png';
import frankkasterUrl from '../sprites/equipos/CA/ca_frankkaster.png';
import drigoUrl from '../sprites/equipos/CA/ca_drigo.png';
import luquitaUrl from '../sprites/equipos/PLM/plm_luquita.png';
import roberUrl from '../sprites/equipos/PLM/plm_rober.png';
import joacoCavanaUrl from '../sprites/equipos/PLM/plm_joacocavana.png';
import alfreUrl from '../sprites/equipos/PLM/plm_alfre.png';
import bederUrl from '../sprites/equipos/PLM/plm_beder.png';
import pelotaUrl from '../sprites/pelotas/pelota.png';
import pelotaTenisUrl from '../sprites/pelotas/ASSET PACK/64x64/tennis.png';
import pelotaBowlingUrl from '../sprites/pelotas/ASSET PACK/64x64/bowling.png';
import pelotaBaseballUrl from '../sprites/pelotas/ASSET PACK/64x64/baseball.png';
import pelotaBasquetUrl from '../sprites/pelotas/ASSET PACK/64x64/basketball.png';
import pelotaGolfUrl from '../sprites/pelotas/ASSET PACK/64x64/golf.png';
import pelotaVoleyUrl from '../sprites/pelotas/ASSET PACK/64x64/valleyball.png';
import pelotaFutbolUrl from '../sprites/pelotas/ASSET PACK/64x64/football.png';
import pastoLargoUrl from '../sprites/cancha/pasto_largo.png';
import pastoCortoUrl from '../sprites/cancha/pasto_corto.png';
import arcoUrl from '../sprites/cancha/arco2.0.png';
import arcoPalosUrl from '../sprites/cancha/arco_palos.png';
import obstaculoUrl from '../sprites/cancha/obstáculo1.png';
import pelotaChicaUrl from '../sprites/pelotas/pelota_2.png';
import botinUrl from '../sprites/efectos/botin.png';
import mareadoUrl from '../sprites/efectos/mareado.png';
import escudo412Url from '../sprites/equipos/412/escudo_412.png';
import escudoTopglobalesUrl from '../sprites/equipos/TG/escudo_topglobales.png';
import escudoCoscuarmyUrl from '../sprites/equipos/CA/escudo_coscuarmy.png';
import escudoPlmUrl from '../sprites/equipos/PLM/escudo_plm.png';

export interface Sprites {
  davo: HTMLImageElement;
  la_cobra: HTMLImageElement;
  teo: HTMLImageElement;
  agusneta: HTMLImageElement;
  benitosdr: HTMLImageElement;
  coker: HTMLImageElement;
  goncho: HTMLImageElement;
  duende: HTMLImageElement;
  zeko: HTMLImageElement;
  joaco_lopez: HTMLImageElement;
  coscu: HTMLImageElement;
  momo: HTMLImageElement;
  grafo: HTMLImageElement;
  frankkaster: HTMLImageElement;
  drigo: HTMLImageElement;
  luquita: HTMLImageElement;
  rober: HTMLImageElement;
  joaco_cavana: HTMLImageElement;
  alfre: HTMLImageElement;
  beder: HTMLImageElement;
  pelota: HTMLImageElement;
  /** Pelotas especiales de la burbuja (64 x 64). */
  pelota_tenis: HTMLImageElement;
  pelota_bowling: HTMLImageElement;
  pelota_baseball: HTMLImageElement;
  pelota_basquet: HTMLImageElement;
  pelota_golf: HTMLImageElement;
  pelota_voley: HTMLImageElement;
  pelota_futbol: HTMLImageElement;
  pasto_largo: HTMLImageElement;
  /** Franja de la cancha chica (600 x 30). */
  pasto_corto: HTMLImageElement;
  arco: HTMLImageElement;
  /** Arco de palos de la cancha chica (50 x 72). */
  arco_palos: HTMLImageElement;
  /** Obstáculo 1: el círculo que flota abajo del marcador (32 x 32). */
  obstaculo: HTMLImageElement;
  /** Pelota de la cancha chica (12 x 12): la mitad de la normal. */
  pelota_chica: HTMLImageElement;
  /** Botín horizontal (24 x 12) que se ve mientras se aprieta patear. */
  botin: HTMLImageElement;
  /** Mareado: 3 fotogramas de 40 x 15 (120 x 15). */
  mareado: HTMLImageElement;
  /** Escudos de cada equipo, para las banderas del selector. */
  escudo_412: HTMLImageElement;
  escudo_topglobales: HTMLImageElement;
  escudo_coscuarmy: HTMLImageElement;
  escudo_plm: HTMLImageElement;
}

const SOURCES: Record<keyof Sprites, string> = {
  davo: davoUrl,
  la_cobra: laCobraUrl,
  teo: teoUrl,
  agusneta: agusnetaUrl,
  benitosdr: benitosdrUrl,
  coker: cokerUrl,
  goncho: gonchoUrl,
  duende: duendeUrl,
  zeko: zekoUrl,
  joaco_lopez: joacoLopezUrl,
  coscu: coscuUrl,
  momo: momoUrl,
  grafo: grafoUrl,
  frankkaster: frankkasterUrl,
  drigo: drigoUrl,
  luquita: luquitaUrl,
  rober: roberUrl,
  joaco_cavana: joacoCavanaUrl,
  alfre: alfreUrl,
  beder: bederUrl,
  pelota: pelotaUrl,
  pelota_tenis: pelotaTenisUrl,
  pelota_bowling: pelotaBowlingUrl,
  pelota_baseball: pelotaBaseballUrl,
  pelota_basquet: pelotaBasquetUrl,
  pelota_golf: pelotaGolfUrl,
  pelota_voley: pelotaVoleyUrl,
  pelota_futbol: pelotaFutbolUrl,
  pasto_largo: pastoLargoUrl,
  pasto_corto: pastoCortoUrl,
  arco: arcoUrl,
  arco_palos: arcoPalosUrl,
  obstaculo: obstaculoUrl,
  pelota_chica: pelotaChicaUrl,
  botin: botinUrl,
  mareado: mareadoUrl,
  escudo_412: escudo412Url,
  escudo_topglobales: escudoTopglobalesUrl,
  escudo_coscuarmy: escudoCoscuarmyUrl,
  escudo_plm: escudoPlmUrl,
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', () => reject(new Error(`No se pudo cargar el sprite: ${src}`)));
    image.src = src;
  });
}

export async function loadSprites(): Promise<Sprites> {
  const keys = Object.keys(SOURCES) as (keyof Sprites)[];
  const images = await Promise.all(keys.map((key) => loadImage(SOURCES[key])));

  const sprites = {} as Sprites;
  keys.forEach((key, index) => {
    sprites[key] = images[index];
  });
  return sprites;
}
