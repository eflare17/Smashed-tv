Build St Kilda for my game Smashed 3D, using multiple agents.

WHERE EVERYTHING GOES
- Repo: eflare17/Smashed-tv
- Start from the branch: smashed-3d-town
- Folder: smashed-3d-town/ (everything for this job goes in here and nowhere else)
- Do the work on a new branch made from it, called claude/smashed-3d-stkilda, and push to that as you go.
- If the folder smashed-3d-town/ isn't there, look for smashed-3d-town.zip and unzip it at the top of the repo. If you can't find that either, stop and tell me.
- Don't touch smashed-3d/ (my friend plays that link), Smashed.html, stkilda/, godot/ or main. Anything that goes into main goes live on my website, so don't merge it. I'll say when.

READ FIRST
smashed-3d-town/CLAUDE.md, then HOW-IT-WORKS.md, then ST-KILDA.md, then look at every picture in look-like-this/. St Kilda has to look like it came from the same game as those pictures.

STEP 1: YOU, ON YOUR OWN
Don't start any agents yet.
1. Run python build.py, then the tests walk.js, two-players.js and pool-rules.js, so we know it all works before you change anything.
2. Build the bones of St Kilda in game/kilda.js: the tram there and back, the ground, road, tram tracks, sea level, where you can walk, cameras, lights, and a plain grey box for every place in the map table in ST-KILDA.md.
3. Make an empty file for each builder, load them all in the right order, and give each one a place to plug in.
4. Walk to every grey box on the keys, alone and with two players.
5. Write down the final positions and exactly how a builder plugs in at the bottom of ST-KILDA.md. Commit and push.

STEP 2: FOUR BUILDERS AT ONCE
Start 4 subagents in the background, all at the same time: Moony (fun park), Shore (bay, beach, pier), Strip (pub, theatre, gardens, tram) and Cakes (Cake Street). Use ordinary subagents, not an agent team, and don't use worktrees: each one owns its own file in the same folder, so they can't clash. Tell each one:
- its name, its one file, its spot on the map and its "something to do" from ST-KILDA.md
- to read CLAUDE.md, HOW-IT-WORKS.md and ST-KILDA.md first
- to look up at least 5 real photos or descriptions of its place before drawing anything, and list the links it used
- to only write its own file, and message you if it needs anything changed somewhere else
- to use its own PORT number for tests: 8131, 8132, 8133, 8134
- to build in this order: shapes, then lights and signs, then the thing you do there, then little details
- to compare its pictures with the real photos and with look-like-this/ when it finishes, fix what's off, then report back what isn't right
Only you commit. Commit and push each builder's file as it finishes.

STEP 3: PUT IT TOGETHER
Walk the whole thing yourself. Fix the joins between places, the lighting and anything too heavy. Then start the Life agent (people, buskers, bin chickens, sounds) on its own file.

STEP 4: CHECK IT
Start one last agent, the Checker, who hasn't seen any of the building. Its job is to break it, using the "Done means" list in ST-KILDA.md: phone, two players, camera all the way round, getting stuck, the draw limits, and the old Shepparton, pool, trip and arena tests. You fix what it finds, then have it check again.

RULES
- Don't stop to ask me things. Pick what fits the game best and write it down under "Decisions" in ST-KILDA.md. Only stop for something that can't be undone.
- Made-up names and our own signs for every business. The laughing face is our own design.
- If you're getting near my usage limit, finish and push the place you're on instead of starting another one.

WHEN YOU'RE DONE
Tell me in plain words: how to play it, one sheet of pictures for each place, what works, and a straight list of what isn't right or hasn't been tested on a real PC or phone.
