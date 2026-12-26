/* Keeps the whole game on the device, so it opens without internet. publish.sh writes the version and the list of files here.
   A new version is loaded in the background, all or nothing; the page lets it take over only in the menus (update in index.html). */
const VERSION = 'afb61ee', FILES = ['app.css','app.js','art-animals.js','art-buildings.js','art-food.js','art-people.js','art-places.js','art-plants.js','art-vehicles.js','build.js','car.js','city.js','drive.js','house.js','icon-180.png','icon-192.png','icon-512.png','icon.svg','index.html','lib/fredoka-LICENSE.txt','lib/fredoka.woff2','lib/three-LICENSE.txt','lib/three.core.js','lib/three.module.js','manifest.webmanifest','paint.js','pictures.js','plane.js','puzzle.js','sound.js','steam.js','train.js','truck.js','voice/airplane.mp3','voice/all-done.mp3','voice/animals.mp3','voice/apple-tree.mp3','voice/apple.mp3','voice/astronaut.mp3','voice/attic.mp3','voice/back-seat.mp3','voice/back-window.mp3','voice/banana.mp3','voice/barn.mp3','voice/bathroom-sink.mp3','voice/bathroom.mp3','voice/bathtub.mp3','voice/beach.mp3','voice/bear.mp3','voice/bed.mp3','voice/bedroom.mp3','voice/big-truck.mp3','voice/broccoli.mp3','voice/build.mp3','voice/building.mp3','voice/buildings.mp3','voice/bumper.mp3','voice/bus.mp3','voice/bush.mp3','voice/butterfly.mp3','voice/cactus.mp3','voice/camping-at-night.mp3','voice/car.mp3','voice/carrot.mp3','voice/castle.mp3','voice/cat.mp3','voice/ceiling.mp3','voice/chair.mp3','voice/chef.mp3','voice/chimney.mp3','voice/city.mp3','voice/coloring.mp3','voice/construction-worker.mp3','voice/corn.mp3','voice/couch.mp3','voice/cow.mp3','voice/crane.mp3','voice/crash.mp3','voice/daisy.mp3','voice/desert.mp3','voice/doctor.mp3','voice/dog.mp3','voice/door.mp3','voice/drive.mp3','voice/driveway.mp3','voice/duck.mp3','voice/dump-bed.mp3','voice/dump-truck.mp3','voice/eggplant.mp3','voice/elephant.mp3','voice/engine.mp3','voice/eraser.mp3','voice/exhaust-pipe.mp3','voice/farmer.mp3','voice/field.mp3','voice/fill.mp3','voice/fire-station.mp3','voice/fire-truck.mp3','voice/firefighter.mp3','voice/fireplace.mp3','voice/fish.mp3','voice/flowers-and-trees.mp3','voice/flowers-in-a-vase.mp3','voice/flowers.mp3','voice/forest.mp3','voice/foundation.mp3','voice/free.mp3','voice/fridge.mp3','voice/front-door.mp3','voice/front-window.mp3','voice/fruits-and-veggies.mp3','voice/fuel-tank.mp3','voice/garage-door.mp3','voice/garage-roof.mp3','voice/garage.mp3','voice/grapes.mp3','voice/grass.mp3','voice/great-job.mp3','voice/grille.mp3','voice/hay.mp3','voice/headlight.mp3','voice/helicopter.mp3','voice/hood.mp3','voice/house-plant.mp3','voice/house.mp3','voice/igloo.mp3','voice/inside-wall.mp3','voice/kitchen-sink.mp3','voice/kitchen.mp3','voice/lake.mp3','voice/lamp.mp3','voice/license-plate.mp3','voice/lighthouse.mp3','voice/lion.mp3','voice/living-room.mp3','voice/mail-carrier.mp3','voice/mailbox.mp3','voice/marker.mp3','voice/mirror.mp3','voice/mountain.mp3','voice/mountains.mp3','voice/nose.mp3','voice/outside-wall.mp3','voice/palm-tree.mp3','voice/park.mp3','voice/path.mp3','voice/pencil.mp3','voice/people.mp3','voice/picket-fence.mp3','voice/pilot-seat.mp3','voice/pilot.mp3','voice/pine-tree.mp3','voice/piston.mp3','voice/places-outside.mp3','voice/play-more.mp3','voice/police-officer.mp3','voice/pond.mp3','voice/pumpkin.mp3','voice/puzzle.mp3','voice/rabbit.mp3','voice/radio.mp3','voice/railroad-crossing.mp3','voice/river.mp3','voice/rock.mp3','voice/rocket.mp3','voice/roof.mp3','voice/rose.mp3','voice/sailboat.mp3','voice/school-bus.mp3','voice/school.mp3','voice/seat.mp3','voice/seats.mp3','voice/side-window.mp3','voice/skyscrapers.mp3','voice/snowman.mp3','voice/snowy-day.mp3','voice/start-again.mp3','voice/station.mp3','voice/stay-inside.mp3','voice/steam-train.mp3','voice/steering-wheel.mp3','voice/stop.mp3','voice/store.mp3','voice/stove.mp3','voice/strawberry.mp3','voice/sunflower.mp3','voice/table.mp3','voice/tail-light.mp3','voice/tail-wing.mp3','voice/tail.mp3','voice/tailgate.mp3','voice/teacher.mp3','voice/toilet.mp3','voice/toolbox.mp3','voice/tractor.mp3','voice/traffic-light.mp3','voice/train.mp3','voice/tree.mp3','voice/trunk.mp3','voice/tulip.mp3','voice/turtle.mp3','voice/tv.mp3','voice/under-the-sea.mp3','voice/vehicles.mp3','voice/volcano-island.mp3','voice/wardrobe.mp3','voice/watermelon.mp3','voice/wheel.mp3','voice/windmill.mp3','voice/window.mp3','voice/windows.mp3','voice/wing-light.mp3','voice/wing.mp3'];
const BOX = 'kids-games-' + VERSION, HOME = new URL('./', location).href;

addEventListener('install', e => e.waitUntil((async () => {
  const box = await caches.open(BOX), left = [...FILES];
  const load = async () => {
    for (let f; (f = left.shift());) {
      if (await box.match(HOME + f)) continue;      // from a try that was cut off
      const r = await fetch(`${HOME}${f}?v=${VERSION}`, { cache: 'reload' });
      if (!r.ok) throw new Error(f + ' ' + r.status);
      if (f === 'index.html' && !(await r.clone().text()).includes(`VERSION = '${VERSION}'`)) throw new Error('The site is just changing');
      await box.put(HOME + f, r);
    }
  };
  await Promise.all([1, 2, 3, 4, 5, 6].map(load));
})()));

addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('kids-games-') && k !== BOX) await caches.delete(k);
  await clients.claim();
})()));

addEventListener('message', e => { if (e.data === 'go') skipWaiting(); });

addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(HOME) || /\/(version\.txt|sw\.js)$/.test(u.pathname)) return;
  const f = HOME + (u.pathname.slice(new URL(HOME).pathname.length) || 'index.html');
  e.respondWith((async () => (await (await caches.open(BOX)).match(f)) || fetch(e.request))());
});
