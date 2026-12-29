# Two board types: bingo, and chutes and ladders

Approved by Brendan on 2026-12-29.

## Why
Hosts want to choose between a classic bingo grid of any shape and a race along a path.

## What it does
1. When making a board, the host picks Bingo or Chutes and Ladders. The type and size can't be changed afterwards.
2. **Bingo:** width and height are chosen separately, each 2 to 10.
3. **Chutes and Ladders:** the host picks a length of 10 to 100 tiles. Tiles are edited exactly as on bingo. The path starts at the bottom left and winds back and forth up to the finish.
4. The host adds chutes and ladders by giving two tile numbers. Going to a higher number is a ladder, to a lower one a chute. The tile it starts on shows the icon and "Go to X". Nothing is drawn between tiles.
5. Players see the same board without the editing controls.

## How a race will play (next piece, not built here)
A team finishes the task on its tile, then the site rolls 1 to 6 for it. A ladder jumps the team ahead and a chute sends it back. First to the last tile wins.

## Changed after Brendan's preview, 2026-12-29
A tile is either a task or a move, not both. The database refuses a chute or ladder from a tile that has a task, and a task on a tile that has one, so nothing the host typed is lost. The tile a team lands on still has its task.

## Not in this piece
Marking tiles done, dice, team positions, winning. These wait for Brendan's answer on instant ticks or host approval.

## Approaches
- **One boards table with a type, tiles shared by position (chosen).** Teams, invites, access rules and tile editing work for both types unchanged. Chutes and ladders get one small table.
- **Separate tables per type.** Repeats every access rule and page.
- **Chute or ladder stored on the tile.** No extra table, but one tile per end can't be enforced as clearly.

## Calls made while writing this up
- Teams start on tile 1, so nothing can start there. Nothing can start on the last tile either.
- A tile holds one end of one chute or ladder, so a landing never sets off a second one.
- Six chutes in a row are refused: no roll of a die could get past them.
- The database change goes live before the code does, so the old site has to keep working on it. `boards.size` and `create_board` stay for that, and can be dropped in a later migration.
