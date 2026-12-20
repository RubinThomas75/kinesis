I recreated the animation as a single page, `/agent/bounce/index.html`. I haven't opened it in a browser, but I checked the physics against the video by hand.

The video is 8 seconds at 1280×720. It shows a blue ball dropping onto a thin horizontal line, bouncing, and settling to rest.

I measured the ball's position in every third frame and fitted a simple gravity-and-bounce model to it:
- **Motion:** the ball starts at rest at the top, falls with constant gravity, and loses about 16% of its speed on each bounce. The model puts the first rebound peak at y≈283, which matches the video.
- **Look:** the ball is 67px across with a lighter-to-darker blue gradient. The ground line is a 2px grey-blue line running from x=168 to x=1113. The background is a near-black navy.
- **Playback:** the 8-second cycle loops, and the stage scales to fit the window.

I only measured the vertical motion, which is all that changes in the video. The ball stays the same size, so I didn't add any squash on impact.
