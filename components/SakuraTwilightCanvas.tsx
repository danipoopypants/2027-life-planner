"use client";

import { useEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { DEFAULT_KOI_THEME, KoiThemeConfig, loadKoiTheme, resolveKoiColor } from "@/lib/koiTheme";

const BONSAI_PALETTE: Record<string, string> = {
  O: "#2B1019", H: "#FFCADD", P: "#F5A4C3", D: "#D9769F", V: "#A8527B",
  B: "#302218", K: "#1B120C", W: "#6B4E38",
};

const BONSAI_SPRITE = [
  "...............................................................................OOOOPPPOOOOOOOOOO........................................................................",
  "..............................................................................OOPPPPPPPPPPPPPPPOO.......................................................................",
  ".............................................................................OOPPPPPPPPPPPPPPPPPOO......................................................................",
  "........................................................................OOOOOOPPPPPPPPPPPPPPPPPPPOOO....................................................................",
  "......................................................................OOOPPPPPPPPPPPPPPPPPPPPPPPPPPOO...................................................................",
  "....................................................................OOOPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOO.................................................................",
  ".......................................................OO.OOOOOOOOOOOPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOOO...OOO.........................................................",
  "...................................................O..OPPOOPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOOOOOPOOOOOOO...O...............................................",
  "..................................................OO..OPPOPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOPPPPPOOOOOO..OO..............................................",
  ".................................................OOPOOPPPPPPPPPPPPPPPPHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOOPOO.............................................",
  "................................................OOPPPPPPPPPPPPPPPPPPPHHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOO............................................",
  "................................................OPPPPPPPPPPPPPPPPPPPPHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOO...........................................",
  ".............................................O..OPPPPPPPPPPPPPPPPPPPHHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOO..........................................",
  "............................................OPOOPPPPPPPPPPPPPPPPPPPPHHPPPPPPDDPPPDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOOOO.......................................",
  "...........................................OPPOOPPPPPPPPPPPPPPPPPPPHDDPPPPPPDDPPDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOOOO.....................................",
  "..........................................OPPPPPPPPPPPPPPPPPPPPPPPPDDDPPPPPDDPPDDDPPPPPDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOO....................................",
  ".........................................OPPPPPPPPPPPPPPPPPPPPPPPPPDDPPPPDDDPPPPPPPPPDDDPPPPPPPPPPPPPPHPPPPPPHHPPPPPPPPPPPPPPPPPPPPPO...................................",
  "........................................OOPPPPPPPPPPPPPPPPPPPPPPPPPDDPPPPDDPPPPPPPPPPDDPPPPPPPPPPPPPPHHPPPPPPHHPPPPPPPPPPPPPPPPPPPPPO...................................",
  "..................................OO....OOOPPPPPPPPPPPPPPPPPPPPPPPDDPPPPDDPPPPPPPPPPPPPPPPPPPPPPPPPPPHHPPPPPHHPPPPPPPPPPPPPPPPPPPPOO....................................",
  ".................................OPPOOOOPPOPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOO...................................",
  "................................OOPPPOOPPPOPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOO..................................",
  "...............................OOPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDDDDDDDDPPPPPPPPPPPPPPPPDDPPPDDPPPPPPPPPDPPPPPPPPPPPPPPPPPOOOOOO..............................",
  "..............................OOPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDDDDDDDDDPPPPPPPPPPPPPDDPPPDDDPPPPPPPDDDPPPPPPPPPPPPPPPPPPPPPPOOO............................",
  ".............................OOPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDDDDDDDPPPPPPPPPPPPPDDPPPDDDDPPPPPPDDPPPPPPPPPPPPPPPPPPPPPPPPPOOO..........................",
  "...........................OOOPPPPPPPPPPPPPPPPHHPPPHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDPPPPPDDDDDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOOOO.......................",
  "..........................OOPPPPPPPPPPPPPPHPPHHHPHHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDDPDDDDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOOO.....................",
  ".........................OPPPPPPPPPPPPPPPHHPPHHPPHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDPPPDDDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOOO...................",
  "........................OPPPPPPPPPPPPPPPHHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOO..................",
  "......................OOPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOO.................",
  "......................OOPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOO................",
  "........................OPPPPPPPPPPPPPPPPPPDDPPPPPPDDDDPPPDDDDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPO................",
  ".......................OPPPPPPPPPPPPPPPPPPDDDPPPPDDDDPPPPPPPDDDDPPPPPPPPPPPPPPPPPPPPPHHPPPPHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPHHPPPPPPPPPPPPPPPPPPPPPPPPPOO...............",
  "......................OOPPPPPPPPPPPPPPPPPPDDPPPPPDDPPPPPPPPPDDDDPPPPPPPPPPPPPPPPPPPPPHHPPPPHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPHHPPPPPPPPPPPPPPPPPPPPPPPPPOO...............",
  "......................OOPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDDPPPPPPPPPPPPPPPPPPHHPPPHHPPPPHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPHHHHPPPPPPPPPPPPPPPPPPPPPPPPOO...............",
  "..................O..OOOPPPPPPPPPPPPPPPPPPPPPPDDDDPPPPPPPDDPPPPPPPPPPPPPPPPPPPHHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPHHHPPPPPPPPPPPPPPPPPPPPPPPPOO...............",
  ".................OO..OOPPPPPPPPPPPPPPPPPPPPPPPDDDDDDPPPPDDPPPPPPPPPPPPPPPPPPPPHHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPHPPPPPPPPPPPPPPPPPPPPPPPPPOO...............",
  ".............OO.OOPOOPPPPPPPPPPPPPPPPPPPPPPPPPPPDDDDDDDDDDPPPPPPPPPPPPPPPPPPDDPDDPPPPPPPPPPPPDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOO...............",
  "...........OOPPOOPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDDDDDPPPPPPPPPPPPPPPPPPDDDDDDPPPPPPPPPPDDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDPPPPPPPPPPPPPPPPPPPPPPPPPOO..OOO..........",
  "..........OOPPPOPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDDPPPPPPPPPPPPPPPPPPPDDDDDPPPPPPPPPPPDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDPPPPPPPPPPPPPPPPPPPPPPPPPPO.OOOOO.........",
  ".........OPPPPPPPPPPPPPPPPPPPPPPPHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDDDPPPPPPPPPPPPPPPPPPPPDPPDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPOPPPPPO........",
  "........OPPPPPPPPPPPPPPPPPPHPPPHHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDPPPPPPPPPPPPDDDDDPPPPPPPPPPPPPPPPDDDPPPPPDPPPPPPPPPDDPPPPPPPPPPPPPPPPPPPPPPO.......",
  ".......OPPPPPPPPPPPPPPPPPPHHPPPHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDDPPPPPPPPPPPPDDDDPPPPPPPPPPPPPPPPDDPPPPPPDPPPPPPPPPDDPPPPPPPPPPPPPPPPPPPPPPPO......",
  "......OPPPPPPPPPPPPPPPPPPHHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPHPPPPPPPPPPPPPDDDDDDDDDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDPPDDDDPPDDPPPPPPPPPPPPPPPPPPPPPPPPPO.....",
  ".......OOPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPHHHPPPPPPPPPPPPDDDDDDDDDDDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDPPPPDDDDDDPPPPPPPPPPPPPPPPPPPPPPPPOO......",
  ".......OOPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPHHPPPPPPPPPPPPPPDDDDDDDDDDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDDPPPPDDDDDPPPPPPPPPPPPPPPPPPPPPPPPPOO......",
  "......OPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDDDPPPPPPPPPPPPPPPHHPPPPPPPPPPPPPPPPDDDDPPDDDDDPPPPPPPPPPPPPHHPPPPPPPPPPPPPPPO.....",
  "....OOPPPPPPPPPPPPPPPPPPDDDDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPHHHPPPPPPPPPPPPPPPDDDDPPPPDDDDDPPPPPPPPPPPHHHPPPPPPPPPPPPPPPPO....",
  "....OOPPPPPPPPPPPPPPPPPPDDDDDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPHHPPPPPPPPPPPPPPPPDDPPPPPPPPDDDPPPPPPPPPPPHHPPPPPPPPPPPPPPPPPOO...",
  ".....OOPPPPPPPPPPPPPPPPPPDDDDPPPPPPPPDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDPPPPDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOO...",
  "......OPPPPPPPPPPPPPPPPPPPPPPPPPPPDDDDDPPPPPPPPPPPPPPPPPPPDDPPPPPPDDDPPPDDDPPPPDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPHHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDPPPPPPPPPPPPPPPPOO...",
  "......OOPPPPPPPPPPPPPPPPPPPPPPPPPPDDDDDPPPPPPPPPPPPPPPPPPPDDPPPPPPDDPPPPDDPPPPPDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDPPPPPPPPPPPPPPPPOO...",
  ".......OOPPPPPPPPPPPPPPPPPPPDDPPPDPPDDDDPPPPPPPPPPPPPPPPPDDDDPPPPPPPPPPPPPPPPPDDPPPPPPPPPPPPPPPPPPPPHHPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDPPPPPPPPPPPPPPPPPPO...",
  "........OOPPPPPPPPPPPPPPPPPDDDPDDDPPPPPPPPPPPPPPPPPPPPPPPPDDDPPPPPPDDDDPPDDPPPPPPPPPPPPPPPPPPPPPPPPHHHPPPPPPPPPPPPPDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPO..",
  ".........OPPPPPPPPPPPPPPPPPDDPPDDPPPPPPPPPPPPPPPPPPPPPPPPPPDPPPPPPPDDDDDPDDPPPPPPPPPPPPPPPPPPPPPPPPHHPPPPPPPPPPPPPPDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPO..",
  ".........OPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDDDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPDPPPPPPPPDPPDDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPOO...",
  ".........OPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDDDPPDDPPPPPPPPPPPPPPPPPPPPDPPPPPPPPPPDDDPPDDDDDDDPPDDDPDDDDPPPPPPPPPPPPPPPPDDDPPPPPPPPPPPPPPPPPPPPPPPOO..",
  "........OOPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDDDDPDDPPPPPPPPPPPPPPPPPPDDDDDPPPPPPPPDDPPPDDDDDDDPPPDPPDDDDDPPPPPPPPPPPPPPPDDDDDPPPPPPPPPPPPPPPPPPPPPPO..",
  "........OPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPDDDDDDDDDDDPPPPPPPPPPPPDDDDDDDDPPPPPPPPPPPPPDDDDDDDDPPPPPPDDDDPPPPPPPPPPPPPPPDDDDDPDDDDDDDDDPPPPPPPPPPPO..",
  ".......OOPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPVPPPPPPPPPPPPPPPPPDDDDDDDDDDDDDDDDDDDPPDDDDDDDDDDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPVPDDDDDDDDDDDDDDDPPPPO..",
  ".......OPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPVVPPPPPPPPPPPPPPPPDDDDDDDDDDDDDDDDDDDDPPDDDDDDDDDDDDDPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPVVPPDDDDDDDDDDDDDDDDPPOO.",
  "......OPPPPPPPPPPPPPPPDDPPPPPPPPPPPPPPPPPPPPVVDDDPPPPPPPPPPPDDDDDDDPPDDDDDDDDDDDDPPDDDDDDDDDDDDDDDDPPPPPPDPPPDDDDDDPPPPPPPPPPPPPPPPPPPPPPPPPPPVVVPPPDDDPPPDDDDDDDDDDDDOO",
  ".......OPPPPPPPPPPPPPDDDDPPPPVPPPPPVPPPPPPPDDDDDDDDDDDDDDDDDDDDDDDPPPDVVDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDPPPDDDDDDDDDDDPPPPPPPVVVPPPPPPPPDDVPPPPPPPPPPPPPPPDDDDDDDDDDDDDOO.",
  "........OPPPPPPPPPPPDDDDDDPVVVVPPPVVVVPPPDDDDDDDDDDDDDDDDDDDDDDDDDPPDDVVDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDPDDDDDDDDDDDDDDPPPPPVVVVVPPPPDDDDVVVPPPPPPPPPPPPDDDDDDDDDDDDDOO..",
  "........OOPPPPPPDDDDDDDDDDDVVVVPPVVVVVVDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDVVDDDDDDDDDDDDDDDDDDDDDDDDDDDDDPPDDDDDDDDDDDDDDDDDDPPPPVVVVVPPDDDDVVVVDDDPPPPPPDDDDDDDDDDDDDDOOO...",
  ".........ODDDDDDDDDDDDDDDDDDDDDDDDDVVVVDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDPPPPDDDDDDDDDDDDDDDDDDDDDDDDDVVVDDDDDDVVVDDDDDDDDDDDDDDDDDDDDDDOO.....",
  ".........OODDDDDDDDDDDDDDDDDDDDDDDDDDVDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDPPPPDDDDDDDDDDDDDDDDDDDDDDDDDDVVVDDDDDDVVVDDDDDDDDDDDDDDDDDDDDOO.......",
  "..........OODDDDDDDDDDDDDDDDDDDDDDDDDDDDDDVVVVDDDDDDDDDDDDDDDDDDDDDVVDDDDDDDVVVVVDDDVVVVVVVDDDDDPPPDDDDDDDDDDDDDDDDDDDDDDDDDDDVVVVDDDVVVVVVDDDDDDDDDDDODDDDDOOOO........",
  "...........OODDDDDDDDDDDDDDDDDDDDDDDDDDDVVDVVVVVDDDDDDDDDDDDDDDDDVVVVVVVVVDDDDVVVVVDDVVVVVVVDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDVVVVVDDDDDDDDDDO.ODDDOO...........",
  "............OODDDDDDDDDDDDDDDDDDDDDDDDDDVVDDVVVVDDDDDDDDDDDDDDDDVVVVVVVVVVVVDDVVVVVVDVVVVVVVVVDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDVVDDDDDDDDDDOO..ODO.............",
  ".............OODDDDDDDOOOOOOODDDDDDDDDDVVDDDDVDDDDDDDDDDDDDDDDDVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVDDDDDDDDVVDDDDVDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDO....O..............",
  "..............OOOODDDOO....OOODDDDDDDDDDDDDDVVVVDDDDDDDDDDDDDVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVDDVVDDDDVVDDVVVVDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDOO...................",
  "................OOODDO.......ODDDDDDDDDDDDDVVVVVVVDDDDDDDDDVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVDVVVDDDVVDVVVVVVVDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDOO....................",
  "...................OO........OODDDDDDDDDDDVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVDDDDDDDDDDDDDOODDVVVVDDDODDOOO.....................",
  "..............................OOOOOODDDDVVVVVVVVVVVVVOVVVVVVVVVVVVVVVVVVVVVVVVVOVVVVVVVVVVVVVVVVVVVVVVVOOVVVVVVVVVVVVVVDDDDDDDODDO..OVVVVVVOO.OOO.......................",
  "..............................OOOOOOOODVVVVVVVVVVVVOOOOVVVVVVVVVVVVVVVVVVVVVVOOOOVVVVVVVVVVVVVVVVVVVVVVOOVVVVVVVVVVVVVVVVDDDDDODDO..OOVVVVOO..OO........................",
  "...............................OOWWWKOOOVVVOOOOOOOOO..OOVVVVVVVVVVVVVVVVVVVVOO...OVVVVVVVVVVVVVVVVVVVVOBBOVVVVVVVVVVVVVVVVVVVOOOO....OOVOOO.............................",
  "................................OOWWWWWOOOOKKOOO.......OVVOOVVVVVVVVVVVVVVOOO.....OVVVVVVVVVVVVVVVVVVOBKKBOVVVVVVVVVVVVVVVVVVOO.......OOO...............................",
  ".................................OOWWWWWOOOKKKOO........OVOOOVVVVVVVVVVVVOO........OOVVVVVVVVVVVVVVVOBBKKBOOOVVVVVVVVVVVVVVVO..........O................................",
  "..................................OOOWWWKKBKKKKOOOOOOO...O..OOOVVVVVVVVVO..........OOOOOVVVVVVVVVVVOBBBKKBKKOOOOVVVVVVVVOVVO............................................",
  "....................................OOOOKKWWWBBBBKKKKOOOOOOOOOOOOOOOOOOO............OOWOOVVOOVOOVVOBBBBKKKKKKOO.OVVVVVOO.OO.............................................",
  "......................................OOOKWWWBBBBBKKKKOOOOOOOOOOOOOOOOOO...........OOWWWOOVOOVOOVOBBBBBKKKKKKO...OOVOOO..OO.............................................",
  "........................................OOWWWWBBBBBKBBBBBBBKKKKOOOOOOOOO..........OOWWWWBBOBBOBBOBBBBBBKKKKKO.....OOO...................................................",
  ".........................................OOOWWWWBBBBKKBBBBBBBBKKBBBKKKKOOOOOO....OOWKWWBBBBBBBKKBBBBBBKKKKKO............................................................",
  "...........................................OOOWWWWBBKKBBBBBBBBBKBBBBKKKKOOOOOOO.OOWWKWBBBBBBBBKKBBBBBKKKKKO.............................................................",
  ".............................................OOOWWWWWKBBBBBBBBBKKBBBBBBBBBKKBBOOOBBWKKBBBBBBBBKKBBBBKKKKKO..............................................................",
  "...............................................OOOWWWKKBBBBBBBBBKKBBBBBBBBBBBBBBBBBBKKKBBBBBBBBKKBBKKKKKO...............................................................",
  ".................................................OOOWWKBBBBBBBBBKKBBBBBBBBBBBBBBBBBBBKKBBBBBBBBBKBBKKKKO................................................................",
  "...................................................OOOKWWWBBBBBBKKBBBBBBBBBBBBBBBBBBBKKBBBBBBBBBKKKKKKO.................................................................",
  ".....................................................OOOWWWWBBBBKKBBBBBBBBBBBBBBBBBBBKKBBBBBBBBBKKKKKO..................................................................",
  ".......................................................OOOWWWWBBKKBBBBBBBBBBBBBBBBBBBKKBBBBBBBBKKKKKO...................................................................",
  ".........................................................OOOOWWWWWBWWBBBBBBBBKWBBBBBBBKKBBBBBBKKKKKO....................................................................",
  "............................................................OOOOOWWWWWBBBBBBKKWBBBBBBBBKBBBBKKKKKOO.....................................................................",
  "..............................................................OOOOOWWWWBBBBBKKWBBBBBBBBKBBBKKKKKOO......................................................................",
  "..................................................................OOOWWWWBBBKKWBBBBBBBBKBBBKKKKOO.......................................................................",
  "....................................................................OOWWWWBBKKWBBBBBBBBKBBKKKKKO........................................................................",
  ".....................................................................OWWWWWBKKBBBBBBBBBKBBKKKKO.........................................................................",
  "....................................................................OOWWWWBBKKBBBBBBBBBKKKKKKOO.........................................................................",
  "....................................................................OWWWWWBBKKBBBBBBBBBBKKKKKO..........................................................................",
  "...................................................................OWWWWWBBBKKBBBBBBBBBBKKKKOO..........................................................................",
  "..................................................................OOWWWWBBBBKKBBBBBBBBBKKKKOO...........................................................................",
  ".................................................................OOWWWWBBBBBKKBBBBBBBBKKKKOO............................................................................",
  "................................................................OOWWWWBBBBBBKKBBBBBBBKKKKOO.............................................................................",
  "................................................................OOWWWWBBBBBKKBBBBBBBKKKKKO..............................................................................",
  "...............................................................OOKWWWBBBBBBKBBBBBBBBKKKKOO..............................................................................",
  "...............................................................OKWWWWBBBBBBKBBBBBBBKKKKKO...............................................................................",
  "...............................................................OWWWWWBBBBBBBBBBBBBKKKKKO................................................................................",
  "...............................................................OWWWWWBBBKBBBBBBBBKKKKKO.................................................................................",
  "..............................................................OOWWWWBBBBKBBBBBBBBKKKKOO.................................................................................",
  "..............................................................OWWWWWBBBKKWWBBBBBBKKKWOOOOO..............................................................................",
  ".............................................................OOWWWWBBBBKWWBBBBBBBBWWWKKKKOO.............................................................................",
  ".............................................................OOWWWWBBBKWWBBBBBBBBBWWBBKKKKOO............................................................................",
  ".............................................................OOWWWWBBKWWBBBBBBBBBWBBBBBKKKKOOOOOO.......................................................................",
  ".............................................................OOWWWWBBWWBBBBBBBKWWBBBBBBBKKKBBKKKOO......................................................................",
  ".............................................................OOWWWWBBWBBBBBBBKKWWBBBBBBBKKBBBKKKKKOO....................................................................",
  "..............................................................OWWWWWBBBBBBBBKKBBBBBBBBBKBBBBBBKKKKKOOO..................................................................",
  "...............................................................OWWWWBBBBBBBKKBBBBBBBBKKBBBBBBBBBKKKKKOOO................................................................",
  "...............................................................OWWWWWBBBBBKKBBBBBBBBBKKBBBBBBBBBBBKKKKKOOO..............................................................",
  ".............................................................OOOWWWWBBBBBKKBBBBBBBBBKBBBBBBBBBBBBBBBKKKKKOOOO...........................................................",
  "...........................................................OOOKWWWWBBBBBBBBBBBBBBBKKBBBBBBBBBKBBBBBBBBBBBKKKOOO.........................................................",
  ".........................................................OOOOKWWWBBBBBBBBBBBBBBBBBKKBBBBBBBBBKBBBBBBBBBBBBKKKKOOO.......................................................",
  ".......................................................OOOWWWWWBBBBBBBBBKBBBBBBBBBKKBBBBBBBBBBBBBBBBBBBKKBBBKKKKOOO.....................................................",
  "......................................................OOWWWWWBBBBBBBBBKKBBBBBBBBBKKBBBBBBBBBBBBBBBBBBBKKBBBBBBKKKKOOO...................................................",
  ".....................................................OOWWWWBBBBBBBBBBBKKBBBBBBBBKKBBBBBBBBBBBBBBBBBBBKKBBBBBBBBKKKKKOOO.................................................",
  "....................................................OOWWWWBBBBBBBBBBBKKBBBBBBBBKKBBBBBBBBBBBBBBBBBBBKKBBBBBBBBBKBBKKKKOO................................................",
  "...................................................OOWWWWBBBBBBBBBBBBKBBBBBBBBBKKBBBBBBBBBBBBBBBBBBBKKBBBBBBBBBKBBBKKKKOO...............................................",
  "..................................................OOWWWWBBBBBBBBBBBBBKBBBBBBBBBKKBBBBBBBBBBBBBBBBBBBKKBBBBBBBBBKBBBBKKKKOO..............................................",
  "..................................................OWWWWWBBBBWKKKKOOOOOOWWWWBBBBKWWBBBBBBBBBBBBKKKKOOOOOOOWWWWBBKBBBBKKKKKOO.............................................",
  ".................................................OOWWKKKKOOOOOOOOOO..OOWWWWWBBBWWBBBBBBBKKBBBKKKKKOO....OOOOOOOOOOOWWKKKKKKO............................................",
  "..................................................OOKKKKOOOOOOOOO......OOWWWWBWWWBBBBBBBKKBBKKKKKO........OOOOOOOOOOWWKKKKKO............................................",
  "...................................................OKKOOO...............OOOWWWWWWBBBBBBBKKBBKKKKOO.................OOOOOKOO.............................................",
  "....................................................OOO...................OOWWWWWBBBBBBBKKBKKKKKO......................OOO..............................................",
  "....................................................OO.....................OOWWWWWBBBBBBKKBKKKKOO.......................O...............................................",
  "............................................................................OOOWWWWBBBBBKKKKKOOO........................................................................",
  "..............................................................................OOOOOOOOOOOOOOOO..........................................................................",
  "...............................................................................OOOOOOOOOOOOOO...........................................................................",
];

const PX_H = 300;
const WATER_Y = 186;

type Ctx = CanvasRenderingContext2D;
type Tree = { img: HTMLCanvasElement; trunk: HTMLCanvasElement; x: number; y: number; phase: number };
type Petal = { x: number; y: number; vy: number; phase: number; color: string; land: number; rest: number };
type Ripple = { x: number; y: number; r: number; a: number };

function rng(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

function box(c: Ctx, color: string, x: number, y: number, w = 1, h = 1) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}

function blob(c: Ctx, color: string, cx: number, cy: number, rx: number, ry: number) {
  c.fillStyle = color;
  for (let dy = -Math.round(ry); dy <= ry; dy++) {
    const s = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry))));
    c.fillRect(Math.round(cx) - s, Math.round(cy) + dy, s * 2 + 1, 1);
  }
}

function glow(c: Ctx, x: number, y: number, r: number, rgb: string, a: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

const TREE_TONES = [
  ["#6E3566", "#A34E86", "#D9769F", "#F5A4C3", "#FFD3E2"],
  ["#4C2A5C", "#73407A", "#9E5890", "#C478A6", "#E6A6C4"],
];

function makeSakura(w: number, h: number, seed: number, tone: number) {
  const rand = rng(seed);
  const [img, c] = makeCanvas(w, h);
  const [trunk, k] = makeCanvas(w, h);
  const tones = TREE_TONES[tone];
  const mid = w / 2;
  const lean = (rand() - 0.5) * w * 0.18;

  const limb = (x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, bend: number) => {
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const x = x0 + (x1 - x0) * u + Math.sin(u * Math.PI) * bend;
      const y = y0 + (y1 - y0) * u;
      const r = r0 + (r1 - r0) * u;
      blob(k, "#21161A", x, y, r, r);
      if (r > 1.5) box(k, "#4A3236", x - r + 1, y);
    }
  };
  limb(mid, h - 2, mid + lean, h * 0.5, w * 0.055, w * 0.03, -lean);
  limb(mid + lean * 0.6, h * 0.62, w * 0.22, h * 0.38, w * 0.028, 0.5, 4);
  limb(mid + lean * 0.8, h * 0.56, w * 0.8, h * 0.34, w * 0.028, 0.5, -4);
  limb(mid + lean, h * 0.52, mid + lean * 1.5, h * 0.22, w * 0.024, 0.5, 3);
  limb(mid, h - 6, mid - w * 0.13, h - 1, w * 0.03, 0.5, 0);
  limb(mid, h - 6, mid + w * 0.13, h - 1, w * 0.03, 0.5, 0);

  const puffs: number[][] = [];
  for (let i = 0; i < 46; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand());
    puffs.push([mid + Math.cos(a) * d * w * 0.37, h * 0.34 + Math.sin(a) * d * h * 0.23, w * (0.06 + rand() * 0.05)]);
  }
  puffs.sort((a, b) => b[1] - a[1]);
  for (const [x, y, r] of puffs) blob(c, tones[0], x, y + 3, r + 1, r * 0.8 + 1);
  puffs.sort((a, b) => a[1] - b[1]).reverse();
  for (const [x, y, r] of puffs) {
    const level = y < h * 0.3 ? 1 : 0;
    blob(c, tones[1 + level], x, y, r, r * 0.75);
    blob(c, tones[2 + level], x + 1, y - r * 0.25, r * 0.7, r * 0.45);
  }
  for (let i = 0; i < w * 3.2; i++) {
    const [x, y, r] = puffs[Math.floor(rand() * puffs.length)];
    const dx = (rand() - 0.5) * r * 2.4;
    const dy = (rand() - 0.6) * r * 1.6;
    const col = dy < -r * 0.3 ? tones[rand() < 0.25 ? 4 : 3] : tones[rand() < 0.5 ? 2 : 1];
    box(c, col, x + dx, y + dy, 2, 1);
  }
  return { img, trunk };
}

function makePagoda(c: Ctx, x: number, base: number, tiers: number, size: number) {
  let y = base;
  box(c, "#1D2149", x - size, y - 3, size * 2, 3);
  y -= 3;
  for (let i = 0; i < tiers; i++) {
    const half = Math.round(size * (1 - i * 0.11));
    box(c, "#2F3468", x - half + 4, y - 8, (half - 4) * 2, 8);
    for (let wx = x - half + 7; wx < x + half - 7; wx += 6) box(c, "#F0BE72", wx, y - 6, 2, 3);
    for (let r = 0; r < 4; r++) box(c, "#12153A", x - half - 3 + r * 3, y - 9 - r, (half + 3 - r * 3) * 2, 1);
    box(c, "#12153A", x - half - 4, y - 10, 2, 1);
    box(c, "#12153A", x + half + 2, y - 10, 2, 1);
    box(c, "#7C78B8", x - half + 3, y - 12, (half - 3) * 2, 1);
    y -= 12;
  }
  box(c, "#12153A", x, y - 10, 1, 10);
  for (let i = 0; i < 3; i++) box(c, "#8A7AA8", x - 1, y - 8 + i * 3, 3, 1);
}

const BONSAI_W = BONSAI_SPRITE[0].length;
const BONSAI_H = BONSAI_SPRITE.length;
function createSakuraScene() {
  let W = 480;
  let pane = 480;
  let cx = 240;
  let moonX = 350;
  const moonY = 46;
  let [back, bk] = makeCanvas(1, 1);
  let [land, lc] = makeCanvas(1, 1);
  let trees: Tree[] = [];
  let petals: Petal[] = [];
  let ripples: Ripple[] = [];
  let stars: number[][] = [];
  let shoot = { x: 0, y: 0, age: 9, next: 1.5 };
  const rand = rng(77);

  const [bonsai, bc] = makeCanvas(BONSAI_W, BONSAI_H);
  BONSAI_SPRITE.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const col = BONSAI_PALETTE[row[x]];
      if (col) box(bc, col, x, y);
    }
  });

  function paintBackdrop() {
    const r = rng(5);
    const sky = ["#070A22", "#0B0F2E", "#11143A", "#171946", "#201E52", "#2D235C", "#3D2964", "#54306B", "#6E3A70", "#8A4772"];
    const band = 150 / sky.length;
    sky.forEach((col, i) => {
      box(bk, col, 0, Math.floor(i * band), W, Math.ceil(band) + 1);
      if (i) for (let x = 0; x < W; x += 2) box(bk, col, x + (i % 2), Math.floor(i * band) - 1);
    });
    box(bk, "#8A4772", 0, 150, W, WATER_Y - 150);
    glow(bk, moonX, moonY, 70, "190,200,255", 0.32);
    blob(bk, "#D9D6F2", moonX, moonY, 22, 22);
    blob(bk, "#FFF8EE", moonX + 1, moonY - 1, 20, 20);
    [[-8, -6, 5], [6, 4, 4], [-3, 9, 3], [9, -8, 2]].forEach(([dx, dy, s]) => blob(bk, "#E6DEEA", moonX + dx, moonY + dy, s, s));

    const ranges = [
      { base: 118, amp: 24, col: "#3C3470", snow: "#8E86BE", step: 74 },
      { base: 142, amp: 20, col: "#2A2860", snow: "", step: 58 },
      { base: 162, amp: 14, col: "#1D214C", snow: "", step: 44 },
    ];
    ranges.forEach((m, n) => {
      const pts: number[][] = [];
      for (let x = -m.step; x <= W + m.step * 2; x += m.step / 2) {
        const peak = pts.length % 2 === 0;
        pts.push([x + r() * 14, m.base + (peak ? -m.amp * (0.5 + r() * 0.5) : m.amp * 0.4 * r())]);
      }
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        for (let x = Math.floor(x0); x < x1; x++) {
          const y = Math.round(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) + (r() - 0.5) * 2);
          box(bk, m.col, x, y, 1, WATER_Y - y);
          if (m.snow && y < m.base - m.amp * 0.45) box(bk, m.snow, x, y, 1, 1 + Math.floor(r() * 4));
        }
      }
      for (let i = 0; i < 9; i++) {
        box(bk, `rgba(160,140,210,${0.028 + n * 0.006})`, 0, m.base - 2 + i * 2, W, 9 - i);
      }
    });

    makePagoda(bk, Math.round(pane * 0.245), 176, 5, 22);
    makePagoda(bk, Math.round(pane * 0.745), 176, 6, 22);
    if (W > pane + 90) makePagoda(bk, pane + Math.round((W - pane) * 0.55), 177, 4, 20);
    for (let x = 0; x < W; x += 7) {
      blob(bk, "#171B3F", x + r() * 4, 179 + r() * 3, 6 + r() * 4, 3 + r() * 5);
    }
    for (let x = 14; x < W; x += 23 + Math.floor(r() * 14)) {
      const y = 175 + Math.floor(r() * 6);
      glow(bk, x, y, 7, "255,190,110", 0.3);
      box(bk, "#E8B066", x - 1, y - 1, 2, 3);
    }
  }

  function resize(newW: number, newPane: number) {
    W = newW;
    pane = newPane;
    cx = Math.round(pane * 0.5);
    moonX = Math.round(pane * 0.855);
    [back, bk] = makeCanvas(W, WATER_Y);
    [land, lc] = makeCanvas(W, WATER_Y);
    paintBackdrop();

    stars = [];
    const r = rng(19);
    for (let i = 0; i < W * 0.32; i++) stars.push([r() * W, r() * r() * 125, r() * 6.28, r()]);

    const spec: number[][] = [
      [pane * 0.31, 58, 50, 1],
      [pane * 0.665, 62, 52, 1],
      [pane * 0.015, 112, 108, 0],
      [pane * 0.13, 78, 72, 0],
      [pane * 0.855, 82, 76, 0],
      [pane * 0.995, 116, 112, 0],
    ];
    if (W > pane + 60) {
      for (let x = pane + 90, i = 0; x < W + 40; x += 84, i++) spec.push([x, 96 + (i % 2) * 16, 92 + (i % 2) * 16, 0]);
    }
    trees = spec.map(([x, w, h, tone], i) => ({
      ...makeSakura(w, h, 101 + i * 37, tone),
      x: Math.round(x - w / 2),
      y: WATER_Y - h - (tone ? 3 : 0),
      phase: i * 1.7,
    }));

    ripples = [];
    petals = Array.from({ length: Math.round(W * 0.2) }, (_, i) => {
      const p = {} as Petal;
      spawn(p, i % 3 === 0);
      p.y += rand() * (p.land - p.y);
      return p;
    });
  }

  function spawn(p: Petal, fromBonsai: boolean) {
    if (fromBonsai || !trees.length) {
      p.x = cx + (rand() - 0.5) * BONSAI_W * 0.9;
      p.y = WATER_Y - BONSAI_H + 30 + rand() * 50;
    } else {
      const t = trees[Math.floor(rand() * trees.length)];
      p.x = t.x + t.img.width * (0.15 + rand() * 0.7);
      p.y = t.y + t.img.height * (0.3 + rand() * 0.25);
    }
    p.vy = 8 + rand() * 9;
    p.phase = rand() * 6.28;
    p.color = ["#FFD3E2", "#F5A4C3", "#F5A4C3", "#D9769F"][Math.floor(rand() * 4)];
    p.land = WATER_Y + 5 + rand() * rand() * 92;
    p.rest = 0;
  }

  function sway(c: Ctx, img: HTMLCanvasElement, x: number, y: number, t: number, phase: number, limit: number, amp: number) {
    for (let row = 0; row < img.height; row += 3) {
      const k = Math.max(0, 1 - row / limit);
      const dx = Math.round(Math.sin(t * 1.3 + phase + row * 0.05) * amp * k);
      const h = Math.min(3, img.height - row);
      c.drawImage(img, 0, row, img.width, h, x + dx, y + row, img.width, h);
    }
  }
  function butterfly(c: Ctx, i: number, t: number, behind: boolean) {
    const homes = [0.1, 0.24, 0.36, 0.64, 0.77, 0.9, 0.56, 0.05];
    const a = t * (0.35 + (i % 3) * 0.08) + i * 2.3;
    if (Math.cos(a) < -0.2 !== behind) return;
    const x = Math.round(pane * homes[i] + Math.sin(a) * 26 + Math.sin(a * 3.1) * 5);
    const y = Math.round(WATER_Y - 17 - Math.max(0, Math.cos(a)) * 30 + Math.sin(a * 4.3) * 4);
    const rgb = i % 3 === 0 ? "150,220,255" : i % 3 === 1 ? "255,220,140" : "255,170,230";
    glow(c, x, y, 9, rgb, 0.55);
    const open = Math.sin(t * 13 + i) > 0 ? 3 : 1;
    box(c, `rgb(${rgb})`, x - open, y - 2, open, 3);
    box(c, `rgb(${rgb})`, x + 1, y - 2, open, 3);
    box(c, `rgba(${rgb},0.75)`, x - Math.max(1, open - 1), y + 1, Math.max(1, open - 1), 1);
    box(c, `rgba(${rgb},0.75)`, x + 1, y + 1, Math.max(1, open - 1), 1);
    box(c, "#FFFFFF", x, y - 2, 1, 4);
  }

  function shore(c: Ctx) {
    const r = rng(31);
    box(c, "#0E1A2A", 0, WATER_Y - 4, W, 4);
    for (let x = 0; x < W; x += 9) {
      const nearTrees = x < pane * 0.4 || x > pane * 0.6;
      const h = nearTrees ? 4 + r() * 7 : 2 + r() * 3;
      blob(c, "#122C32", x + r() * 5, WATER_Y - 4, 6 + r() * 5, h);
      blob(c, "#1F4444", x + r() * 5 + 1, WATER_Y - 4 - h * 0.45, 3 + r() * 3, h * 0.4);
      if (r() < 0.45) box(c, r() < 0.5 ? "#D9769F" : "#8F6BC4", x + r() * 8, WATER_Y - 5 - r() * h, 2, 1);
      if (r() < 0.3) blob(c, "#33385C", x + 4, WATER_Y - 2, 3 + r() * 3, 2);
    }
  }

  function stoneLantern(c: Ctx, x: number, t: number) {
    const y = WATER_Y - 2;
    const a = 0.34 + Math.sin(t * 3 + x) * 0.05;
    glow(c, x, y - 14, 22, "255,185,100", a);
    box(c, "#3B3F66", x - 4, y - 3, 9, 3);
    box(c, "#3B3F66", x - 1, y - 11, 3, 8);
    box(c, "#FFD58A", x - 3, y - 17, 7, 6);
    box(c, "#3B3F66", x, y - 17, 1, 6);
    box(c, "#4B507D", x - 6, y - 19, 13, 2);
    box(c, "#4B507D", x - 3, y - 21, 7, 2);
    box(c, "#4B507D", x, y - 23, 1, 2);
  }

  function bridge(c: Ctx, t: number) {
    const half = Math.round(Math.min(132, pane * 0.27));
    const deck = (x: number) => Math.round(WATER_Y - 5 - 30 * Math.cos(((x - pane) / half) * (Math.PI / 2)));
    const end = Math.min(W, pane + half);
    for (let x = pane - half; x < end; x++) {
      const y = deck(x);
      box(c, "#4A1430", x, y, 1, 8);
      box(c, "#C4364F", x, y, 1, 3);
      box(c, "#F06A78", x, y, 1, 1);
      box(c, "#E0505F", x, y - 13, 1, 2);
      box(c, "#8C2440", x, y - 7, 1, 1);
    }
    for (let x = pane - half + 2; x < end; x += 17) {
      const y = deck(x);
      box(c, "#A32C47", x, y - 14, 3, 14);
      box(c, "#FF8F8F", x, y - 16, 3, 2);
      if (y + 8 < WATER_Y - 3) box(c, "#3A1028", x, y + 8, 3, WATER_Y - y - 8);
    }
    for (let x = pane - half + 36; x < end; x += 51) {
      const y = deck(x) - 20;
      glow(c, x + 1, y, 15, "255,180,100", 0.42 + Math.sin(t * 2.6 + x) * 0.05);
      box(c, "#FFCB7A", x - 1, y - 3, 5, 6);
      box(c, "#7A1F35", x - 1, y - 4, 5, 1);
      box(c, "#7A1F35", x - 1, y + 3, 5, 1);
    }
  }

  function render(ctx: Ctx, t: number, dt: number) {
    lc.clearRect(0, 0, W, WATER_Y);
    lc.drawImage(back, 0, 0);

    for (const [x, y, ph, big] of stars) {
      if (Math.hypot(x - moonX, y - moonY) < 34) continue;
      const a = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + big) + ph));
      box(lc, `rgba(255,248,235,${a})`, x, y);
      if (big > 0.94 && a > 0.75) {
        box(lc, "rgba(255,248,235,0.5)", x - 1, y, 3, 1);
        box(lc, "rgba(255,248,235,0.5)", x, y - 1, 1, 3);
      }
    }

    shoot.age += dt;
    shoot.next -= dt;
    if (shoot.next <= 0) shoot = { x: W * (0.1 + rand() * 0.55), y: 8 + rand() * 40, age: 0, next: 4 + rand() * 6 };
    if (shoot.age < 0.9) {
      for (let i = 0; i < 22; i++) {
        const u = shoot.age * 150 - i * 2;
        if (u < 0) break;
        const a = (1 - i / 22) * (1 - shoot.age / 0.9);
        box(lc, `rgba(255,244,230,${a})`, shoot.x + u, shoot.y + u * 0.42, i < 3 ? 2 : 1, 1);
      }
    }

    for (let i = 0; i < 4; i++) {
      const x = ((i * 190 + t * (2 + i)) % (W + 160)) - 80;
      const y = 40 + ((i * 29) % 52);
      for (let j = 0; j < 4; j++) box(lc, "rgba(176,156,224,0.11)", x + j * 9 - 30, y + j * 2, 70 - j * 13, 2);
    }

    trees.forEach((tr, i) => {
      lc.drawImage(tr.trunk, tr.x, tr.y);
      sway(lc, tr.img, tr.x, tr.y, t, tr.phase, tr.img.height * 0.9, i < 2 ? 1.2 : 2.4);
    });

    for (let i = 0; i < 8; i++) butterfly(lc, i, t, true);
    shore(lc);
    [pane * 0.09, pane * 0.29, pane * 0.67].forEach((x) => stoneLantern(lc, Math.round(x), t));
    bridge(lc, t);

    glow(lc, cx, WATER_Y - 75, 112, "255,170,215", 0.2);
    blob(lc, "#1C2240", cx, WATER_Y, 62, 9);
    blob(lc, "#1F4A45", cx - 4, WATER_Y - 4, 50, 6);
    blob(lc, "#34685A", cx - 14, WATER_Y - 7, 22, 2);
    blob(lc, "#3A3F6B", cx + 55, WATER_Y - 1, 10, 5);
    blob(lc, "#3A3F6B", cx - 58, WATER_Y - 1, 8, 4);
    sway(lc, bonsai, cx - Math.round(BONSAI_W / 2), WATER_Y - BONSAI_H - 1, t, 0, BONSAI_H * 0.55, 1.6);
    for (let i = 0; i < 8; i++) butterfly(lc, i, t, false);

    ctx.clearRect(0, 0, W, PX_H);
    ctx.drawImage(land, 0, 0);

    const depth = PX_H - WATER_Y;
    box(ctx, "#0A1030", 0, WATER_Y, W, depth);
    for (let d = 0; d < depth; d++) {
      const wave = Math.round(Math.sin(d * 0.55 - t * 2.1) * (0.4 + d * 0.032) + Math.sin(d * 0.21 + t * 1.3) * (d * 0.02));
      const src = Math.max(0, WATER_Y - 1 - Math.floor(d * 1.08));
      ctx.globalAlpha = 0.72 - (d / depth) * 0.34;
      ctx.drawImage(land, 0, src, W, 1, wave, WATER_Y + d, W, 1);
    }
    ctx.globalAlpha = 1;
    const shade = ctx.createLinearGradient(0, WATER_Y, 0, PX_H);
    shade.addColorStop(0, "rgba(14,20,62,0.18)");
    shade.addColorStop(1, "rgba(5,8,28,0.66)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, WATER_Y, W, depth);
    box(ctx, "rgba(170,160,230,0.4)", 0, WATER_Y, W, 1);

    for (let d = 8; d < depth; d += 3) {
      const span = Math.max(3, 22 - Math.abs(d - 46) * 0.38 + Math.sin(t * 3 + d) * 4);
      const x = moonX + Math.sin(t * 2 + d * 0.7) * 4;
      box(ctx, `rgba(255,246,230,${0.5 - d / 300})`, x - span / 2, WATER_Y + d, Math.round(span), 1);
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 6; i++) {
      const top = cx - 62 + i * 24;
      const a = 0.035 + 0.025 * Math.sin(t * 0.9 + i * 2);
      ctx.fillStyle = `rgba(255,190,220,${Math.max(0, a)})`;
      ctx.beginPath();
      ctx.moveTo(top, WATER_Y - 66);
      ctx.lineTo(top + 6, WATER_Y - 66);
      ctx.lineTo(top - 26, WATER_Y + 62);
      ctx.lineTo(top - 44, WATER_Y + 62);
      ctx.fill();
    }
    for (let i = 0; i < 90; i++) {
      const a = Math.sin(t * (1.1 + (i % 5) * 0.23) + i * 4.7);
      if (a < 0.25) continue;
      const d = 4 + ((i * 37) % 70);
      const x = cx - 30 + (((i * 61) % 150) - 75) * (0.55 + d / 110);
      box(ctx, `rgba(255,196,222,${a * 0.4})`, x + Math.sin(t + i) * 2, WATER_Y + d, 2 + (i % 4), 1);
    }
    ctx.restore();

    petals.forEach((p, i) => {
      if (p.rest > 0) {
        p.rest -= dt;
        p.x += dt * 2;
        if (p.rest <= 0) spawn(p, i % 3 === 0);
      } else {
        p.y += p.vy * dt;
        p.x += (Math.sin(t * 1.6 + p.phase) * 11 - 2) * dt;
        if (p.y >= p.land) {
          p.rest = 1 + rand() * 2;
          ripples.push({ x: p.x, y: p.land, r: 1, a: 0.5 });
        }
      }
      ctx.globalAlpha = p.rest > 0 ? Math.min(1, p.rest) * 0.7 : 1;
      const flat = p.rest > 0 || Math.sin(t * 4 + p.phase) > 0;
      box(ctx, p.color, p.x, p.y, flat ? 2 : 1, flat ? 1 : 2);
    });
    ctx.globalAlpha = 1;
    ripples = ripples.filter((rp) => rp.a > 0.03);
    ripples.forEach((rp) => {
      rp.r += 7 * dt;
      rp.a -= 0.4 * dt;
      const col = `rgba(255,205,228,${Math.max(0, rp.a)})`;
      box(ctx, col, rp.x - rp.r, rp.y, 3, 1);
      box(ctx, col, rp.x + rp.r - 2, rp.y, 3, 1);
      box(ctx, col, rp.x - rp.r / 2, rp.y + 2, Math.round(rp.r), 1);
    });
  }

  return { resize, render };
}

const ROUTES = [
  { name: "Goals", href: "/goals" },
  { name: "Study Hub", href: "/study" },
  { name: "Planner", href: "/planner" },
  { name: "Habits", href: "/habits" },
  { name: "Health", href: "/gym" },
  { name: "My Resources", href: "/resources" },
  { name: "Journal", href: "/journal" },
];

const WATER_LOTUS_SPOTS = [
  { rx: 0.20, ry: 0.68 },
  { rx: 0.78, ry: 0.67 },
  { rx: 0.48, ry: 0.72 },
  { rx: 0.18, ry: 0.81 },
  { rx: 0.80, ry: 0.80 },
  { rx: 0.35, ry: 0.87 },
  { rx: 0.66, ry: 0.86 },
];

type LotusNode = {
  i: number;
  route: (typeof ROUTES)[number];
  rx: number;
  ry: number;
  phase: number;
  bloom: number;
  hovered: boolean;
};

const LOTUS_SPRITE = [
  "............................OOOOOOOO............................",
  "............................OPLLLLPO............................",
  "............................OLLLLPLO............................",
  "........................OOOOLLLLPLLLOOOO........................",
  "........................OPPLLLLPLLLLPLLO........................",
  "........................OMLLLLPLLLLPLLLO........................",
  "........................OPLLLPLLLLPLLLLO........................",
  ".................OOO.OOOPPLLPLLLLPLLLLPPOOOOOO..................",
  "...............OOPPPOOPPPPLPLLLLPLLLLPLPPMOPPPOO................",
  "..............OPPPPPPOPPPMPLLLLPLLLLPLLMPPOPPPPPO...............",
  "..............OPPPPPPOMMPPLLLLPLLLLPLLLPPPOPPPPPO...............",
  "..............OPPPPMMOPPPPLLLPLLLLPLLLLPPPOPPMMPO...............",
  "..............OPMMPPPOPPPPPPPMMPPPPPPPPPPPOMPPPPO...............",
  "..............OPPPPPPOPPPPMMPPPPPPPPPPPMMPOPPPPPO...............",
  "........OOO..OPPPPPPPRRMYYPPPYYYYYYPMMPYYORRPPPPPO..OOO.........",
  "......OOMPPOOPPPPPPPMRROYYPPPYYYYYYPPPPYYPRRPPMMPPOOPPPOO.......",
  ".....OPPPPPOPPPPPMMPPRRPYYPPPYYYYYYPPPPYYPRRMPPPPPPOPPPPMO......",
  ".....OPPPPPPOPMMPPPPPRRPYYPMMPYYYYYPPPPYYMRRPPPPPPOPPMMPPO......",
  ".....OPPPPPMOPPPPPPPPPRRMYYPPPPPPPPPPMYYPRRPPPPPPPOMPPPPPO......",
  ".OOOOPPPMMPPOPPPPPPPPMRRPYYOPPPPPPMMOOYYPRRPPPPMMPOPPPPPPPOOOO..",
  ".OPPPMMPPPPPPOPPPPMMPPRRPPYYOPPMMPPOPYYPPRRPMMPPPOPPPPPPPMMPPO..",
  ".OMMPPPPPPPPPOPMMPPPPPPRRPYY.OPPPPOOPYYPRRMPPPPPPOPPPPMMPPPPPO..",
  ".OPPPPPPPPPPMMOPPPPPPRPPRROYY.OPPO..YYMRRPRPPPPPOPPMMPPPPPPPPO..",
  ".OPPPPPPPMMPPPPOPPPPPPRORR...YYOO.YY.OPRRRPPPPPOMMPPPPPPPPPPPO..",
  ".OPPPPMMPPPPPPPPOPPMMOORPRR...........RRROOPPMOPPPPPPPPPPPMMPO..",
  ".OPMMPPPPPPPPPPPMOOOOPPPPPORR.OOOO..RRPPPPMOOOPPPPPPPPPMMPPPPO..",
  "..OPPPPPPPPPPMMPPPPOPPPPPPMOOOPPPPOOOPPMMPPPOPPPPPPPMMPPPPPPO...",
  "...OPPPPPPMMPPPPPPPOPPPMMPPPPPPPPPPPMMPPPPPPOPPPPMMPPPPPPPPO....",
  "....OPPMMPPPPPPPPPOPMMPPPPPPPPPPPMMPPPPPPPPPOPMMPPPPPPPPPPO.....",
  "....OMMMPPPPPMMPPMOPMMPPPPPMMPMMPPMMPPPPPMMMMOPPMMPPPPPMMMO.....",
  "....OMMPPPPPMMMMPOPMMPPPPPMMMPPPPMMPPPPPMMPPPOPMMPPPPMMMPPO.....",
  ".....OPPPPPMMPPPPOMMPPLPMMMPLPPPMMLPPMMMLPPPOPMMPPMMPMMPPO......",
  ".....OPPMMMMPSPPPMOPPMMSMLPPSPPLMSMMPLMMPPPSOMMMMPPPMMPPPO......",
  "......OSPMMPSPPPMMOMPPSMMPPSPPMMMPPPPMMPPPSOMMPSPPPMMPPPO.......",
  "......KOMMPSPPPMMPPOPSMMPPSPMMMSPPPPMMPPPMOMMPSPPPMMPPMO........",
  ".....KHHOPSPMMMMPPPOOMMPPMMPMMSPPPPMMPMMSPOOPSPPPMMMMPOKKK......",
  "...KKGGGGOOOOMMPPOOKOMMMSPPMMSPPPPMMMPPSPOKKOOPPMMOOOOGGGGK.....",
  "..KGGGGGGGGHHOOOOGGGKOPSPPMMSPPPMMMPPPSPOGGGGHOOOOGGGGGGGGGK....",
  "..KGGGGGGHHGGGGGGGGGGGOPPMMSPMMPMMPPPSPOGGGHHGGGGGGGGGGGGGGGK...",
  "..KGGGGHHGGGGGGGGGGGGGGOOMMMPPPMMPPPSPMOGHHGGGGGGGGGGGGGGGHHGK..",
  "..KGGHHGGGGGGGGGGGGGGGHHGOPPPPMMPPPSMMOHHGGGGGGGGGGGGGGGHHGGGK..",
  "..KHHGGGGGGGGGGGGGGGHHGGGGOPPMMPPMMPMOHGGGGGGGGGGGGGGGHHGGGGGK..",
  "..KHHHHHHHHHHHHHHHHHHHHHHHHOOMMMPSPOOHHHHHHHHHHHHHHHHHHHHHHHHK..",
  "..KGGGGGGGGGGGGGHHGGGGGGGGGGGOPPSPOGGGGGGGGGGGGGGGHHGGGGGGGGGK..",
  "...KTTTTTTTTTTHHTTTTTTTTTTTTTTOSPOTTTTTTTTTTTTTTHHTTTTTTTTTTK...",
  "....KKTTTTTTHHTTTTTTTTTTTTTTTHHOOTTTTTTTTTTTTTHHTTTTTTTTTTKK....",
  "......KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK......",
  "................................................................",
];

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r},${g},${b})`;
}
export default function SakuraTwilightCanvas({ backgroundOnly = false }: { backgroundOnly?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const badgeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const themeRef = useRef<KoiThemeConfig>(DEFAULT_KOI_THEME);
  const hoveredRef = useRef<number | null>(null);
  const selectedRef = useRef<number | null>(null);
  const moveModeRef = useRef<boolean>(false);
  const draggingIdxRef = useRef<number | null>(null);
  const draggedMovedRef = useRef<boolean>(false);
  const moveHoverIdxRef = useRef<number | null>(null);
  const lotusesRef = useRef<LotusNode[]>([]);

  useEffect(() => {
    themeRef.current = loadKoiTheme();
    const onTheme = (e: Event) => {
      const custom = e as CustomEvent<KoiThemeConfig>;
      themeRef.current = custom.detail || loadKoiTheme();
    };
    window.addEventListener("koi:theme-updated", onTheme);
    return () => window.removeEventListener("koi:theme-updated", onTheme);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const main = canvas.getContext("2d")!;
    const [px, ctx] = makeCanvas(1, PX_H);
    const scene = createSakuraScene();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = 0;
    let sceneW = 0;
    let width = 0;
    let height = 0;

    let savedSpots = WATER_LOTUS_SPOTS;
    try {
      const raw = window.localStorage.getItem("planner2027_sakura_spots");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length === ROUTES.length) savedSpots = parsed;
      }
    } catch {}

    lotusesRef.current = ROUTES.map((route, i) => ({
      i,
      route,
      rx: savedSpots[i]?.rx ?? WATER_LOTUS_SPOTS[i].rx,
      ry: savedSpots[i]?.ry ?? WATER_LOTUS_SPOTS[i].ry,
      phase: i * 1.1,
      bloom: 0,
      hovered: false,
    }));

    const onMoveToggle = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      moveModeRef.current = Boolean(custom.detail);
    };
    const onContainerPointerDown = (e: PointerEvent) => {
      if (!moveModeRef.current) return;
      const rect = container.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const padX = Math.min(72, rect.width * 0.18);
      let closestIdx: number | null = null;
      let closestDist = 48;
      lotusesRef.current.forEach((l, idx) => {
        const lx = Math.min(rect.width - padX, Math.max(padX, rect.width * l.rx));
        const ly = Math.min(rect.height - 96, Math.max(rect.height * 0.62, rect.height * l.ry));
        const d = Math.hypot(mx - lx, my - ly);
        if (d < closestDist) {
          closestDist = d;
          closestIdx = idx;
        }
      });
      if (closestIdx !== null) {
        draggingIdxRef.current = closestIdx;
        draggedMovedRef.current = false;
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (moveModeRef.current && draggingIdxRef.current === null) {
        const rect = container.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const padX = Math.min(72, rect.width * 0.18);
        let found: number | null = null;
        let bestDist = 48;
        lotusesRef.current.forEach((l, idx) => {
          const lx = Math.min(rect.width - padX, Math.max(padX, rect.width * l.rx));
          const ly = Math.min(rect.height - 96, Math.max(rect.height * 0.62, rect.height * l.ry));
          const d = Math.hypot(mx - lx, my - ly);
          if (d < bestDist) {
            bestDist = d;
            found = idx;
          }
        });
        moveHoverIdxRef.current = found;
        container.style.cursor = found !== null ? "grab" : "";
      } else if (draggingIdxRef.current !== null) {
        container.style.cursor = "grabbing";
      } else {
        container.style.cursor = "";
      }
      if (draggingIdxRef.current === null) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      draggedMovedRef.current = true;
      const l = lotusesRef.current[draggingIdxRef.current];
      if (!l) return;
      l.rx = Math.min(0.88, Math.max(0.12, (e.clientX - rect.left) / rect.width));
      l.ry = Math.min(0.89, Math.max(0.62, (e.clientY - rect.top) / rect.height));
    };
    const onPointerUp = () => {
      if (draggingIdxRef.current !== null) {
        draggingIdxRef.current = null;
        const spots = lotusesRef.current.map((l) => ({ rx: l.rx, ry: l.ry }));
        window.localStorage.setItem("planner2027_sakura_spots", JSON.stringify(spots));
      }
    };

    window.addEventListener("garden:move-mode", onMoveToggle);
    container.addEventListener("pointerdown", onContainerPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    const drawLotuses = (t: number, dt: number) => {
      if (backgroundOnly) return;
      const scaleX = px.width / Math.max(1, sceneW);
      const scaleY = PX_H / Math.max(1, height);
      const padX = Math.min(72, width * 0.18);

      lotusesRef.current.forEach((l) => {
        l.hovered =
          hoveredRef.current === l.i ||
          selectedRef.current === l.i ||
          (moveModeRef.current && (moveHoverIdxRef.current === l.i || draggingIdxRef.current === l.i));
        l.bloom += ((l.hovered ? 1 : 0) - l.bloom) * Math.min(1, dt * 6);

        const cfg = themeRef.current;
        const isDefault = cfg.mode === "default";
        const midColor = isDefault ? "#F48FB1" : resolveKoiColor(cfg, l.i, t);

        const dotEl = dotRefs.current[l.i];
        if (dotEl) {
          dotEl.style.backgroundColor = midColor;
          dotEl.style.boxShadow = `0 0 8px ${midColor}`;
        }

        const screenLx = Math.min(width - padX, Math.max(padX, width * l.rx));
        const screenLy = Math.min(height - 96, Math.max(height * 0.62, height * l.ry)) + Math.sin(t * 1.6 + l.phase) * 3;
        const lx = Math.round(screenLx * scaleX);
        const ly = Math.round(screenLy * scaleY);

        if (l.bloom > 0.04) {
          glow(ctx, lx, ly - 8, Math.round(24 + l.bloom * 8), "255,215,235", 0.38 * l.bloom);
        }

        const palette: Record<string, string> = {
          O: isDefault ? "#E94E70" : shadeHex(midColor, 0.55),
          P: isDefault ? "#F9D8E2" : shadeHex(midColor, 1.22),
          L: isDefault ? "#FFF0F3" : shadeHex(midColor, 1.38),
          M: midColor,
          S: shadeHex(midColor, 0.85),
          D: shadeHex(midColor, 0.68),
          Y: "#FFDC1A",
          R: "#FF8500",
          K: "#0D2B1B",
          G: "#1B5E38",
          H: "#287A4A",
          T: "#134227",
        };

        const spriteW = LOTUS_SPRITE[0]?.length ?? 64;
        const spriteH = LOTUS_SPRITE.length;
        const [spCanvas, spCtx] = makeCanvas(spriteW, spriteH);
        for (let r = 0; r < spriteH; r++) {
          const row = LOTUS_SPRITE[r];
          for (let c = 0; c < row.length; c++) {
            const col = palette[row[c]];
            if (col) box(spCtx, col, c, r);
          }
        }

        // Petals open outward & upward as `l.bloom` increases on hover/click
        const drawW = Math.round(spriteW * (0.56 + l.bloom * 0.16));
        const drawH = Math.round(spriteH * (0.54 + l.bloom * 0.14));
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(spCanvas, lx - Math.floor(drawW / 2), ly - drawH + 6, drawW, drawH);

        const el = badgeRefs.current[l.i];
        if (el) {
          const clampedLeft = Math.min(width - 66, Math.max(66, screenLx));
          el.style.left = `${clampedLeft}px`;
          el.style.top = `${Math.max(76, screenLy - 38 - Math.round(l.bloom * 6))}px`;
          el.style.transform = "translate(-50%, -100%)";
          el.style.opacity = l.hovered ? "1" : "0.95";
          el.style.display = "block";
        }
      });
    };
    const draw = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const t = now / 1000;
      scene.render(ctx, t, dt);
      drawLotuses(t, dt);
      main.imageSmoothingEnabled = false;
      main.drawImage(px, 0, 0, sceneW, height);
    };
    const loop = (now: number) => {
      draw(now);
      raf = requestAnimationFrame(loop);
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      width = rect.width;
      height = rect.height;
      sceneW = Math.max(rect.width, window.innerWidth);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(sceneW * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${sceneW}px`;
      canvas.style.height = `${height}px`;
      main.setTransform(dpr, 0, 0, dpr, 0, 0);
      px.width = Math.max(170, Math.round((PX_H * sceneW) / height));
      scene.resize(px.width, Math.round(px.width * Math.min(1, rect.width / sceneW)));
      draw(performance.now());
    };

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    window.addEventListener("resize", resize);
    resize();
    if (!still) raf = requestAnimationFrame(loop);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("garden:move-mode", onMoveToggle);
      container.removeEventListener("pointerdown", onContainerPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      cancelAnimationFrame(raf);
    };
  }, [backgroundOnly]);

  const handleBadgeClick = (i: number, href: string) => () => {
    if (moveModeRef.current || draggedMovedRef.current) {
      draggedMovedRef.current = false;
      return;
    }
    selectedRef.current = i;
    setTimeout(() => router.push(href), 260);
  };

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ imageRendering: "pixelated" }}
        className="fixed inset-0 block z-0 pointer-events-none"
      />
      {!backgroundOnly && (
        <div className="absolute inset-0 w-full h-full pointer-events-auto">
          {ROUTES.map((route, i) => {
            const active = pathname === route.href;
            return (
              <div
                key={route.href}
                ref={(el) => { badgeRefs.current[i] = el ?? null; }}
                onMouseEnter={() => { hoveredRef.current = i; }}
                onMouseLeave={() => { if (hoveredRef.current === i) hoveredRef.current = null; }}
                onPointerDown={() => { if (moveModeRef.current) { draggingIdxRef.current = i; draggedMovedRef.current = false; } }}
                onClick={handleBadgeClick(i, route.href)}
                onKeyDown={(e) => { if (e.key === "Enter") handleBadgeClick(i, route.href)(); }}
                className={`absolute z-20 inline-flex items-center gap-1.5 rounded-full border border-pink-200/50 bg-[#231538]/85 backdrop-blur-xl px-3.5 py-1.5 text-xs font-medium text-pink-50 shadow-[0_6px_20px_rgba(12,8,28,0.45)] transition-colors duration-300 cursor-pointer select-none hover:border-white hover:bg-[#2E1B4A]/95 ${active ? "ring-1 ring-white/85" : ""}`}
                role="button"
                tabIndex={0}
                style={{ display: "none" }}
              >
                <span
                  ref={(el) => { dotRefs.current[i] = el ?? null; }}
                  className="w-2 h-2 rounded-full bg-[#F9A8D4]"
                />
                {route.name}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
