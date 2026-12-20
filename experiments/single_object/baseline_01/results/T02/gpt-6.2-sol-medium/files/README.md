# Bouncing Ball

A browser recreation of an eight-second animation: a blue ball drops onto a thin line, rebounds with diminishing height, and comes to rest. The scene is drawn in SVG and animated in the browser; it does not use any frames from the reference video.

Open `index.html` directly or run `python3 -m http.server 43123` in this folder and visit `http://localhost:43123/`. Playback starts automatically, unless reduced motion is enabled. Click or tap the scene (or focus it and press Space) to pause, resume, or replay.

The scene uses the reference's 1280 × 720 coordinate system. The motion follows constant gravity with a coefficient of restitution of 0.84, and the final frame holds the ball at rest.
