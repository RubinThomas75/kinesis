The reference clip is a looping bounce: a shaded blue ball falls onto a thin line and rebounds on a dark background. I rebuilt that as a browser animation in `index.html`.

The ball follows the measured motion from the clip. It starts at the top, accelerates downward, touches the line, and rises back to the same peak every 1.2 seconds. Across the 8-second clip, the recreation stays within about one pixel of the original ball position, and the average pixel difference is about 0.04.

Open `index.html` in a browser, or use the local server already running at `http://127.0.0.1:8765/`.

<video src="/opt/cursor/artifacts/blue_bounce_recreation.mp4"></video>
<video src="/opt/cursor/artifacts/reference_vs_recreation.mp4"></video>

The side-by-side video shows the original clip on the left and the recreation on the right.
