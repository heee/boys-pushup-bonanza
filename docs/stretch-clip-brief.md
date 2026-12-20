# Stretches mode — video clip brief

For generating the 16 stretch demo clips with a video model. Plan:
docs/stretch-mode-plan.md.

## Style (all clips — match the Kettlebell clips)

- **Character:** the same figure as the Kettlebell clips — stylized, faceless
  3D clay-style adult man, athletic build, short dark-brown hair, orange tank
  top with dark-brown side panels, orange shorts, barefoot.
- **Background:** plain, seamless, no floor texture, no mat, no room. Only a
  soft contact shadow under the body.
  - Dark version: solid **#0E0C08** (near black).
  - Light version: solid **#F7F1E5** (warm cream).
  - Generate both from the same motion (or one, then recolor the background).
- **Camera:** locked off — no pan, zoom or cut. Full body in frame with a
  little margin; the figure stays centered.
- **Framing:** standing stretches portrait **3:4**; floor stretches landscape
  **4:3** (top-down where noted).
- **Motion:** a calm **hold loop** — the figure is already *in* the stretch
  and breathes slowly (chest rises and falls, the stretch deepens very
  slightly on each exhale). No entering or leaving the pose. Cat-cow is the
  only full-movement clip.
- **Loop:** 4–6 s, first and last frame identical so it loops seamlessly.
- **Delivery:** MP4 (H.264), no audio, short side ≥ 600 px, ~20–30 fps.
  File names: `<id>-dark.mp4` and `<id>-light.mp4`.
- **One side only** for ⇄ stretches — the side given below. The app mirrors
  it for the other side.

## The 16 clips

### 1. `neck-side-tilt` — Neck side tilt ⇄ · portrait, front view
Standing tall, feet hip-width. Head tilts so the **right ear** lowers toward
the right shoulder; right hand rests lightly on the left side of the head
(no pulling). Left arm hangs straight down, left shoulder pressed down and
away from the ear. Face forward, not turned.

### 2. `standing-side-reach` — Standing side reach ⇄ · portrait, front view
Standing, feet hip-width. **Right arm** reaches up and over the head toward
the left; torso bends sideways to the **left** in a long arc (no twisting or
leaning forward). Left hand rests on the left hip. Hips stay square.

### 3. `doorway-chest` — Doorway chest stretch ⇄ · portrait, 3/4 view from the front-left
A simple door frame (plain vertical post in a muted tone matching the
palette) on the figure's **right**. Right forearm flat against the frame,
elbow bent 90° at shoulder height. **Left foot** half a step forward; chest
gently turned away from the frame to the left, opening the right chest and
front of the shoulder. Upright posture, no arching.

### 4. `cat-cow` — Cat-cow · landscape, side view (figure facing right)
On hands and knees: wrists under shoulders, knees under hips. Full cycle:
start in a flat neutral tabletop → **cow** (belly lowers, chest moves
forward, tailbone and gaze lift) → back through neutral → **cat** (spine
rounds up to the ceiling, chin tucks, tailbone tucks) → neutral. Slow, ~6 s,
starts and ends in neutral tabletop.

### 5. `thread-the-needle` — Thread the needle ⇄ · landscape, 3/4 view from the front
From hands and knees, the **right arm** slides under the chest to the left,
palm up, until the right shoulder and right side of the head rest on the
floor. Left hand stays planted on the floor. Hips stay over the knees. Upper
back visibly rotated.

### 6. `low-lunge-reach` — Low lunge reach ⇄ · landscape, side view (facing right)
**Left knee** down on the floor, **right foot** forward with the right knee
over the ankle. Hips pushed forward and pelvis slightly tucked so the stretch
is at the front of the left hip; torso upright; both arms reaching straight
overhead. The front knee does not travel past the toes.

### 7. `half-kneeling-hamstring` — Half-kneeling hamstring ⇄ · landscape, side view (facing right)
From the low lunge, hips shifted back over the **left knee**. **Right leg**
straight out in front, heel on the floor, toes pointing up. Flat back, hinging
forward from the hips (no rounding); fingertips on the floor either side of
the right leg.

### 8. `downward-dog` — Downward Dog · landscape, side view (facing right)
Inverted V: hands shoulder-width, feet hip-width, hips high, long flat back,
arms in line with the torso, head between the arms. Heels reaching toward the
floor (they need not touch); knees straight or very slightly bent.

### 9. `pigeon` — Pigeon ⇄ · landscape, 3/4 view from the front
**Right shin** angled across the floor in front of the body, right knee
toward the right hand, right foot toward the left hip. **Left leg** extended
straight back, top of the foot on the floor. Hips square and low; torso
upright, hands on the floor either side of the front knee.

### 10. `lying-hamstring` — Lying hamstring stretch ⇄ · landscape, side view
Lying on the back, head relaxed on the floor. **Left leg** straight along the
floor. **Right leg** raised straight toward the ceiling, both hands holding
behind the right thigh, drawing it gently toward the chest. Lower back stays
on the floor.

### 11. `lying-quad` — Lying quad stretch ⇄ · landscape, side view
Lying on the **left side**, head resting on the extended left arm. **Right
knee** bent, right hand holding the right ankle, heel drawn toward the glute;
knees level with each other, hips pressed slightly forward. Left leg straight.

### 12. `childs-pose` — Child's Pose · landscape, side view (facing right)
Kneeling, big toes together, knees apart. Hips sink back onto the heels,
torso folds forward between the thighs, arms extended forward on the floor,
forehead resting on the floor.

### 13. `cobra` — Cobra (Upward Dog) · landscape, side view (facing right)
Lying face down, legs straight and tops of the feet on the floor. Hands under
the shoulders press the chest up; hips and thighs stay on the floor, elbows
softly bent, shoulders down away from the ears, gaze forward.

### 14. `lying-figure-four` — Lying figure four ⇄ · landscape, side view
Lying on the back, both knees bent. **Right ankle** crossed over the left
knee (figure 4). Hands clasp behind the left thigh and draw both legs toward
the chest. Head and shoulders relaxed on the floor.

### 15. `lying-spinal-twist` — Lying spinal twist ⇄ · landscape, **top-down** view
Lying on the back, arms out to the sides in a T, palms down. **Right knee**
bent and dropped across the body to the **left**, toward the floor; left leg
straight. Head turned to look right. Both shoulders stay on the floor.

### 16. `butterfly` — Butterfly · landscape, front view
Seated upright on the floor, soles of the feet together close to the body,
knees dropping out to the sides. Hands hold the feet, spine tall, chest open.

## Delivery

Drop the files into `assets/stretch/` (or send them over) — each clip goes
live as soon as it's wired in; until then the stretch shows the built-in
drawn figure.
