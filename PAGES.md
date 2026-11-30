# Why this repo has a .nojekyll

GitHub Pages runs Jekyll over the whole repository before publishing it. Jekyll treats every `.md` file as a page
to render -- and `godot/assets/voxel/retro/test_cart.md` is not Markdown at all. It is the Sega Mega Drive ROM the
retro games room plays on its TV, and `.md` is the Mega Drive's own file extension.

Jekyll opened it, hit its binary bytes, and killed the build:

    Rendering: godot/assets/voxel/retro/test_cart.md
    Error: The source text contains invalid characters for the used encoding UTF-8

A failed Pages build publishes nothing, so the site silently froze on the last one that worked (25 Nov 2026,
89f64c1) while every push after it looked fine in git. Six builds of the voxel game -- the wheelie bin's lid, room
at the Carousel, the Corvette -- sat in `main` for days without ever reaching the website, and nothing said so.

`.nojekyll` turns Jekyll off. Pages then serves the files exactly as they are, which is all this repository ever
wanted: it holds finished game builds (`voxel-play/`, `godot-play/`, `stkilda/`, `smash-play/` and the rest), not a
Jekyll site. Deploys are faster for it too.

Keep the file. Deleting it puts Jekyll back, and the ROM breaks the build again.

If the site ever stops updating, the place to look is the repository's Actions tab, under "pages build and
deployment" -- a failing deploy there is invisible from git alone.
