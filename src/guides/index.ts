import type { Guide } from './types';
import { AUTHOR } from '../lib/author';
import { rumours } from './rumours';
import { darkSide } from './dark-side-of-the-moon';
import { fallen } from './fallen';
import { thriller } from './thriller';
import { whiteAlbum } from './white-album';
import { taylorSwift1989 } from './taylor-swift-1989';
import { taylorSwiftSpeakNow } from './taylor-swift-speak-now';
import { taylorSwiftFolklore } from './taylor-swift-folklore';
import { taylorSwiftReputation } from './taylor-swift-reputation';
import { taylorSwiftMidnights } from './taylor-swift-midnights';

import { blonde } from './frank-ocean-blonde';
import { callMeIfYouGetLost } from './tyler-the-creator-call-me-if-you-get-lost';
import { kindOfBlue } from './miles-davis-kind-of-blue';
import { abbeyRoad } from './the-beatles-abbey-road';
import { ledZeppelinIV } from './led-zeppelin-iv';
import { hotelCalifornia } from './eagles-hotel-california';
import { nevermind } from './nirvana-nevermind';
import { okComputer } from './radiohead-ok-computer';
import { purpleRain } from './prince-purple-rain';
import { backInBlack } from './ac-dc-back-in-black';
import { whatsGoingOn } from './marvin-gaye-whats-going-on';
import { songsInTheKeyOfLife } from './stevie-wonder-songs-in-the-key-of-life';
import { joniBlue } from './joni-mitchell-blue';
import { tapestry } from './carole-king-tapestry';
import { petSounds } from './the-beach-boys-pet-sounds';
import { wishYouWereHere } from './pink-floyd-wish-you-were-here';
import { aja } from './steely-dan-aja';
import { backToBlack } from './amy-winehouse-back-to-black';
import { sgtPepper } from './the-beatles-sgt-peppers';
import { randomAccessMemories } from './daft-punk-random-access-memories';
import { fleetwoodMac1975 } from './fleetwood-mac-fleetwood-mac';
import { bornToRun } from './bruce-springsteen-born-to-run';
import { toPimpAButterfly } from './kendrick-lamar-to-pimp-a-butterfly';
import { bridgeOverTroubledWater } from './simon-and-garfunkel-bridge-over-troubled-water';
import { stickyFingers } from './the-rolling-stones-sticky-fingers';
import { aLoveSupreme } from './john-coltrane-a-love-supreme';
import { ziggyStardust } from './david-bowie-ziggy-stardust';
import { inRainbows } from './radiohead-in-rainbows';
import { whenWeAllFallAsleep } from './billie-eilish-when-we-all-fall-asleep';
import { bornToDie } from './lana-del-rey-born-to-die';
import { revolver } from './the-beatles-revolver';
import { theWall } from './pink-floyd-the-wall';
import { ledZeppelinII } from './led-zeppelin-ii';
import { brothersInArms } from './dire-straits-brothers-in-arms';
import { bloodOnTheTracks } from './bob-dylan-blood-on-the-tracks';
import { theDoors } from './the-doors-the-doors';
import { areYouExperienced } from './jimi-hendrix-are-you-experienced';
import { harvest } from './neil-young-harvest';
import { paranoid } from './black-sabbath-paranoid';
import { exodus } from './bob-marley-exodus';
import { arcticMonkeysAM } from './arctic-monkeys-am';
import { masterOfPuppets } from './metallica-master-of-puppets';
import { nightAtTheOpera } from './queen-a-night-at-the-opera';
import { disintegration } from './the-cure-disintegration';
import { ten } from './pearl-jam-ten';
import { abraxas } from './santana-abraxas';
import { whosNext } from './the-who-whos-next';
import { appetite } from './guns-n-roses-appetite-for-destruction';
import { yellowBrickRoad } from './elton-john-goodbye-yellow-brick-road';
import { miseducation } from './lauryn-hill-miseducation';
import { cosmosFactory } from './creedence-clearwater-revival-cosmos-factory';
import { vanHalen } from './van-halen-van-halen';
import { waltzForDebby } from './bill-evans-waltz-for-debby';
import { joshuaTree } from './u2-the-joshua-tree';
import { illmatic } from './nas-illmatic';
export const guides: Guide[] = [rumours, darkSide, fallen, thriller, whiteAlbum, taylorSwift1989, taylorSwiftSpeakNow, taylorSwiftFolklore, taylorSwiftReputation, taylorSwiftMidnights, blonde, callMeIfYouGetLost, kindOfBlue, abbeyRoad, ledZeppelinIV, hotelCalifornia, nevermind, okComputer, purpleRain, backInBlack, whatsGoingOn, songsInTheKeyOfLife, joniBlue, tapestry, petSounds, wishYouWereHere, aja, backToBlack, sgtPepper, randomAccessMemories, fleetwoodMac1975, bornToRun, toPimpAButterfly, bridgeOverTroubledWater, stickyFingers, aLoveSupreme, ziggyStardust, inRainbows, whenWeAllFallAsleep, bornToDie, revolver, theWall, ledZeppelinII, brothersInArms, bloodOnTheTracks, exodus, paranoid, harvest, areYouExperienced, theDoors, arcticMonkeysAM, masterOfPuppets, nightAtTheOpera, disintegration, ten, miseducation, yellowBrickRoad, appetite, whosNext, abraxas, illmatic, joshuaTree, waltzForDebby, vanHalen, cosmosFactory];
// Every guide uses the shared author byline, bio and photo, so they change in one place.
for (const g of guides) g.author = AUTHOR;
export const guideBySlug = (slug: string) => guides.find((g) => g.slug === slug);

/** Newest first. Guides published the same day keep the order they were added in, newest first. */
export const latestFirst: Guide[] = guides
  .map((g, i) => ({ g, i }))
  .sort((a, b) => b.g.published.localeCompare(a.g.published) || b.i - a.i)
  .map((x) => x.g);
