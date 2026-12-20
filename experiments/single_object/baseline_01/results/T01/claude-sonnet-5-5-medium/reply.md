I recreated the animation as a single page, `/agent/bounce/index.html`. I haven't run it or compared it frame by frame against the clip.

The clip is a blue ball bouncing on a thin floor line, on a dark navy background. I measured it frame by frame and matched these details:
- **Canvas:** it's laid out at 1280×720 and scales to fit the window. The background is `#060e15`.
- **Ball:** it's 67 px across, horizontally centered, with a light-to-dark blue radial gradient. It doesn't squash on impact.
- **Floor:** a faint 2 px line at y≈622 that runs from x=170 to x=1110.
- **Motion:** one full bounce takes 1.2 s and loops. The ball's center runs from y=156 at the top to y=588 at the floor. It accelerates downward and decelerates upward, as in the clip.

To view it, open `/agent/bounce/index.html` in a browser.
