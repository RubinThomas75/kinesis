I recreated the animation as a single canvas page at `/agent/pendulum/index.html`. I haven't opened it in a browser, so I haven't compared it to the video visually or recorded a check.

The clip is an 8-second, 1280×720 video of a blue ball swinging on a thin line from a small ring pivot, on a near-black background. The ball starts about 46° out to one side and swings through, with the swing getting smaller as it goes. It settles near vertical by about 5 seconds, then drifts slightly.

To match the motion, I measured the ball's position in every video frame (60 fps) and replay that angle track in the page, interpolated and looping every 8 seconds. This copies the real motion, including the small drift near the end, rather than simulating a pendulum. The pivot sits at (640, 140) and the line is 400 px long. The ball radius, colors and gradient are eyeballed from the video, so they may be slightly off.

To view it, open the file in a browser.
