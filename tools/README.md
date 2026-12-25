# Pictures

Every picture of the scene is drawn by code. To draw them again (needs Google Chrome):

    node tools/art.mjs portrait:img/utsav-rai-portrait.webp:.88 photo:img/utsav-rai.jpg:.86 about:img/utsav-rai-morning.jpg:.86
    node tools/art.mjs cloudsFar:img/clouds-far.webp:.8 cloudsMid:img/clouds-mid.webp:.8 cloudsNear:img/clouds-near.webp:.8 dawn:img/dawn.webp:.86

`js/portrait-draw.js` is the character, `js/portrait-scene.js` adds the light, `js/portrait-worker.js` runs the live version.
`img/share.jpg` (1200x630) is a screenshot of the opening scene.
