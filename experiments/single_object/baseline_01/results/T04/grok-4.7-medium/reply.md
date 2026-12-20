The source clip is an 8-second damped pendulum: a blue bob on a silver rod, swinging from a hollow pivot and settling toward vertical. I rebuilt that motion as a browser animation in `index.html`.

The recreation uses the same 1280×720 layout, navy background, hollow pivot ring, thin rod, and shaded blue bob. The swing follows a damped pendulum fitted to the clip, starting about 53° to the right and losing amplitude on each pass. After 8 seconds it holds nearly still; click the canvas to play it again.

Frame checks stayed within about 1 pixel of the source, and a side-by-side review found the two clips virtually indistinguishable. Live playback, damping, the settle, and click-to-replay all checked out.

<video src="/opt/cursor/artifacts/pendulum_recreation.mp4"></video>

<video src="/opt/cursor/artifacts/source_vs_recreation.mp4"></video>

The local preview is at `http://127.0.0.1:8765/`. Publishing is waiting on a repository for this new project.
