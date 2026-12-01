# Exercise illustration credits

The exercise illustrations shown in this app are unmodified works from the
**Workout Guide** library — <https://github.com/bryllim/workout-guide> —
by Bryl Lim, which in turn builds on the Everkinetic pose library. They are
fetched at request time by `app/api/exercise-media/[slug]/[frame]/route.js`
and are not stored in this repository.

|                |                                                                                               |
| -------------- | --------------------------------------------------------------------------------------------- |
| Creator        | Bryl Lim — <https://bryllim.com>                                                              |
| Asset licence  | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)                               |
| Library source | <https://github.com/bryllim/workout-guide> (MIT for code; the visual assets are CC BY-SA 4.0) |
| Original poses | [Everkinetic](https://github.com/everkinetic/data), CC BY-SA 4.0                              |

The library's own description of its changes to the source poses: rasterised on
a transparent 512 × 512 canvas, recolored for monochrome display, and
vector-traced. No further changes were made for this app — the SVGs are served
as published, with three frames per movement.

Only the movements used by this app's exercise library are requested (39
movements). The artwork remains licensed under CC BY-SA 4.0: it may be reused
and adapted, including commercially, provided the attribution above is kept
and any derivative artwork is shared under the same licence. The application's
own source code is not affected by that licence.

The app shows the credit next to each illustration and at the foot of the day's
training board.
