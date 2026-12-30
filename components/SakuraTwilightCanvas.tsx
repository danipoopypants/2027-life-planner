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

    if (petals.length === 0) {
      ripples = [];
      petals = Array.from({ length: Math.round(W * 0.2) }, (_, i) => {
        const pt = {} as Petal;
        spawn(pt, i % 3 === 0);
        pt.y += rand() * (pt.land - pt.y);
        return pt;
      });
    }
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

  function render(ctx: Ctx, t: number, dt: number, onWater?: () => void) {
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

    onWater?.();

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

const LOTUS_FRAMES: string[][] = [
  [
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    ".............................4..............................",
    "............................441.............................",
    "............................451.............................",
    "..........................4455414...........................",
    ".........................414545141..........................",
    "........................45444513151.........................",
    "........................44445551311.........................",
    ".......................4444555541311........................",
    "......................444444444331114.......................",
    "......................414444444433141.......................",
    "..................llll444444444433311lllll..................",
    ".............lllllGGG45444444444333141lllllllll.............",
    "..........lllGGGGGGGG44133333333222131llllllllllll..........",
    "........llGGGvvGGGGGG44133333333222131lllllllvvlllll........",
    "......llGGGGGGGGvvGGG44133333333222131llllvvllllllllll......",
    "....llGGGGGGGGGGGGGvG44131133333442131GGvlllllllllllllll....",
    "...lgggggGGGGGGGGGGGG11113313331444444vGGGGllllllllllllll...",
    "..lggggvvvvvvGGGGGGGG45443221213344451GGGGGGGGGvvvvvvlllll..",
    ".kgggggggggggggGGGvvv44443322133334441GvvvGGGGGGGGlldGllllk.",
    ".kggggggggggggggggGGG44443331123334431GGGGGGGGGGGGGGklllllk.",
    ".kggggggggggggggggvvgG443332122233331GGGvvGGGGGGGGGGGGGGllk.",
    ".kgggggvdGvvvggggggggg433332212232221Gkkkkkkkkkkkkkkkkkkkkk.",
    ".kvvggggkgggggggggggggg1332221221221Gk......................",
    "..kggggggggggggggggvgggg11111g11111GGGkkkk..................",
    "...kggggggggggggvvggggggggvggggggvGGGGGGGGkkkk..............",
    "....kkgggggggvvggggggggggvggggggggvggGGGGGGGGvkkkk..........",
    "......kkggvvvgggggggggggvvggggggggvvggggGGGGGdGvvvkkkk......",
    "........kkgggggdGgggggggvggggggggggvgggggggGGkGGGGkk........",
    "..........kkkggkgggggggvvggggggggggvvggggggggggkkk..........",
    ".............kkkkkggggvvdGggggggggggvvggggkkkkk.............",
    "..................kkkkkkkkkkkkkkkkkkkkkkkk..................",
    "............................................................",
  ],
  [
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    ".............................4..............................",
    "............................441.............................",
    "...........................44511............................",
    ".........................114554144..........................",
    "........................45455554151.........................",
    "........................45444413151.........................",
    ".......................4544455413141........................",
    "......................444445555413111.......................",
    "......................444444444331111.......................",
    ".....................41144444444331441......................",
    "..................lll45444444444333151llll..................",
    ".............lllllGGG45444444444333151lllllllll.............",
    "..........lllGGGGGGGG44133333333222131llllllllllll..........",
    "........llGGGvvGGGGG4441333333332221311llllllvvlllll........",
    "......llGGGGGGGGvvGG4441333333332221331lllvvllllllllll......",
    "....llGGGGGGGGGGGGGv4441333333332221311Gvlllllllllllllll....",
    "...lgggggGGGGGGGGGGGG13111113331144421vGGGGllllllllllllll...",
    "..lggggvvvvvvGGGGGGGG41433221313344441GGGGGGGGGvvvvvvlllll..",
    ".kgggggggggggggGGGvvv44443222133334441GvvvGGGGGGGGlldGllllk.",
    ".kggggggggggggggggGGG44443331123334441GGGGGGGGGGGGGGklllllk.",
    ".kggggggggggggggggvvg44433331223333431GGvvGGGGGGGGGGGGGGllk.",
    ".kgggggvdGvvvggggggggg433332212233221Gkkkkkkkkkkkkkkkkkkkkk.",
    ".kvvggggkggggggggggggg433322212212221k......................",
    "..kggggggggggggggggvggg111111g111111GGkkkk..................",
    "...kggggggggggggvvggggggggvggggggvGGGGGGGGkkkk..............",
    "....kkgggggggvvggggggggggvggggggggvggGGGGGGGGvkkkk..........",
    "......kkggvvvgggggggggggvvggggggggvvggggGGGGGdGvvvkkkk......",
    "........kkgggggdGgggggggvggggggggggvgggggggGGkGGGGkk........",
    "..........kkkggkgggggggvvggggggggggvvggggggggggkkk..........",
    ".............kkkkkggggvvdGggggggggggvvggggkkkkk.............",
    "..................kkkkkkkkkkkkkkkkkkkkkkkk..................",
    "............................................................",
  ],
  [
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    ".............................4..............................",
    "............................441.............................",
    "...........................44431............................",
    ".........................1.44511.4..........................",
    "........................41445541141.........................",
    "........................45455554151.........................",
    ".......................4544444433151........................",
    ".......................4444445113141........................",
    ".....................44444455554131311......................",
    ".....................44444444443311311......................",
    ".....................41144444444331441......................",
    "..................lll45444444444333151llll..................",
    ".............lllllGGG44444444444333141lllllllll.............",
    "..........lllGGGGGGG4441333333332221431lllllllllll..........",
    "........llGGGvvGGG41444133333333222143141llllvvlllll........",
    "......llGGGGGGGGvvG444413333333322213311llvvllllllllll......",
    "....llGGGGGGGGGGGGG444413333333322213311vlllllllllllllll....",
    "...lgggggGGGGGGGGGGG4331111333331441221GGGGllllllllllllll...",
    "..lggggvvvvvvGGGGGGG4111332113113444441GGGGGGGGvvvvvvlllll..",
    ".kgggggggggggggGGGvvv45442221213334451GvvvGGGGGGGGlldGllllk.",
    ".kggggggggggggggggGGG44443321123334441GGGGGGGGGGGGGGklllllk.",
    ".kggggggggggggggggvvg44433321122333431GGvvGGGGGGGGGGGGGGllk.",
    ".kgggggvdGvvvgggggggg44433322122333331kkkkkkkkkkkkkkkkkkkkk.",
    ".kvvggggkggggggggggggg433322212222221k......................",
    "..kggggggggggggggggvgg1133221g1112211Gkkkk..................",
    "...kggggggggggggvvgggggg1111ggg1111GGGGGGGkkkk..............",
    "....kkgggggggvvggggggggggvggggggggvggGGGGGGGGvkkkk..........",
    "......kkggvvvgggggggggggvvggggggggvvggggGGGGGdGvvvkkkk......",
    "........kkgggggdGgggggggvggggggggggvgggggggGGkGGGGkk........",
    "..........kkkggkgggggggvvggggggggggvvggggggggggkkk..........",
    ".............kkkkkggggvvdGggggggggggvvggggkkkkk.............",
    "..................kkkkkkkkkkkkkkkkkkkkkkkk..................",
    "............................................................",
  ],
  [
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    ".............................4..............................",
    "............................441.............................",
    "............................441.............................",
    "........................4..44411..1.........................",
    "........................11434512144.........................",
    ".......................4514455511451........................",
    ".......................4554555541551........................",
    ".......................4544444433151........................",
    "....................1.444444451333131.4.....................",
    "....................4144444455513313141.....................",
    "....................4444444555541313141.....................",
    "....................4111144444433114441.....................",
    "..................ll4554444444443315551lll..................",
    ".............lllllGG4544444444443331451llllllll.............",
    "..........lllGGGGGGG4441444444443331431lllllllllll..........",
    "........llGGGvvGG1114441333333332221431444lllvvlllll........",
    "......llGGGGGGGGv4554441333333332221431551vvllllllllll......",
    "....llGGGGGGGGGGGG45444133333333222133151lllllllllllllll....",
    "...lgggggGGGGGGGGG45433111333333244122141GGllllllllllllll...",
    "..lggggvvvvvvGGGGGG413113211333113444211GGGGGGGvvvvvvlllll..",
    ".kgggggggggggggGGGv441433222121333445411vvGGGGGGGGlldGllllk.",
    ".kggggggggggggggggGG4544432211233344451GGGGGGGGGGGGGklllllk.",
    ".kggggggggggggggggvvg44433321122333441GGvvGGGGGGGGGGGGGGllk.",
    ".kgggggvdGvvvgggggggg44433322122333431kkkkkkkkkkkkkkkkkkkkk.",
    ".kvvggggkgggggggggggg44333322122332231......................",
    "..kggggggggggggggggvgg4333221g1112221Gkkkk..................",
    "...kggggggggggggvvggggg111111g111111GGGGGGkkkk..............",
    "....kkgggggggvvggggggggggvggggggggvggGGGGGGGGvkkkk..........",
    "......kkggvvvgggggggggggvvggggggggvvggggGGGGGdGvvvkkkk......",
    "........kkgggggdGgggggggvggggggggggvgggggggGGkGGGGkk........",
    "..........kkkggkgggggggvvggggggggggvvggggggggggkkk..........",
    ".............kkkkkggggvvdGggggggggggvvggggkkkkk.............",
    "..................kkkkkkkkkkkkkkkkkkkkkkkk..................",
    "............................................................",
  ],
  [
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    ".............................4..............................",
    "............................441.............................",
    "............................441.............................",
    "...........................44431............................",
    ".......................411.44411.441........................",
    ".......................4134455411441........................",
    ".......................4513455512451........................",
    "......................455444444315541.......................",
    "......................455444444331541.......................",
    "...................11.444444441433131.44....................",
    "...................444444444554133133141....................",
    "...................444444445555413133141....................",
    "...................441111444444331144411....................",
    "..................l445534444444433145511ll..................",
    ".............lllllG445444444444433314511lllllll.............",
    "..........lllGGGGGG444444444444433314431llllllllll..........",
    "........llGGGvvG111444413333333322214431444llvvlllll........",
    "......llGGGGGGG45554444133333333222143315551llllllllll......",
    "....llGGGGGGGGGG455444413333333322214331551lllllllllllll....",
    "...lgggggGGGGGGGG4554331333333332221221541Gllllllllllllll...",
    "..lggggvvvvvvGGGG4551331111133311144221441GGGGGvvvvvvlllll..",
    ".kgggggggggggggGGG45411332221213334444341vGGGGGGGGlldGllllk.",
    ".kggggggggggggggggG415443322112333344541GGGGGGGGGGGGklllllk.",
    ".kggggggggggggggggvv4544333211223334451GvvGGGGGGGGGGGGGGllk.",
    ".kgggggvdGvvvgggggggg44433322122333441kkkkkkkkkkkkkkkkkkkkk.",
    ".kvvggggkgggggggggggg44433322122333331......................",
    "..kggggggggggggggggvg44333221g11122231kkkk..................",
    "...kggggggggggggvvgggg4113111g1112111GGGGGkkkk..............",
    "....kkgggggggvvgggggggggg1ggggggg1vggGGGGGGGGvkkkk..........",
    "......kkggvvvgggggggggggvvggggggggvvggggGGGGGdGvvvkkkk......",
    "........kkgggggdGgggggggvggggggggggvgggggggGGkGGGGkk........",
    "..........kkkggkgggggggvvggggggggggvvggggggggggkkk..........",
    ".............kkkkkggggvvdGggggggggggvvggggkkkkk.............",
    "..................kkkkkkkkkkkkkkkkkkkkkkkk..................",
    "............................................................",
  ],
  [
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................441.............................",
    "............................441.............................",
    "...........................44431............................",
    ".......................11..44441..44........................",
    "......................443143451214441.......................",
    "......................411344554114441.......................",
    "......................455145555414551.......................",
    "......................455444444315551.......................",
    ".....................44544444443314511......................",
    "..................41144444444444331431441...................",
    "..................44444444444511331431441...................",
    "..................44344444455554131431341...................",
    "..................44111134444443312144411...................",
    "..................44554144444444331455511l..................",
    ".............lllll44544444444444333144511llllll.............",
    "..........lllGGGGG44444444444444333144311lllllllll..........",
    "........llGGGvv11114444133333333222144314444lvvlllll........",
    "......llGGGGGG4555544441333333332221443155551lllllllll......",
    "....llGGGGGGGG4555544441333333332221433155551lllllllllll....",
    "...lgggggGGGGGG45554433133333333222122315541lllllllllllll...",
    "..lggggvvvvvvGGG455513311113333311442215441GGGGvvvvvvlllll..",
    ".kgggggggggggggGG4551313222122213334421441GGGGGGGGlldGllllk.",
    ".kgggggggggggggggg41113322211212333444411GGGGGGGGGGGklllllk.",
    ".kggggggggggggggggvv1544333111223334454GvvGGGGGGGGGGGGGGllk.",
    ".kgggggvdGvvvggggggg4444333221223334441kkkkkkkkkkkkkkkkkkkk.",
    ".kvvggggkgggggggggggg44433322122333441......................",
    "..kggggggggggggggggvg44333221g11122231kkkk..................",
    "...kggggggggggggvvgggg4333211g1112221GGGGGkkkk..............",
    "....kkgggggggvvgggggggg1111ggggg1111gGGGGGGGGvkkkk..........",
    "......kkggvvvgggggggggggvvggggggggvvggggGGGGGdGvvvkkkk......",
    "........kkgggggdGgggggggvggggggggggvgggggggGGkGGGGkk........",
    "..........kkkggkgggggggvvggggggggggvvggggggggggkkk..........",
    ".............kkkkkggggvvdGggggggggggvvggggkkkkk.............",
    "..................kkkkkkkkkkkkkkkkkkkkkkkk..................",
    "............................................................",
  ],
  [
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    ".............................4..............................",
    "............................441.............................",
    "...........................44431............................",
    "......................41...44441...41.......................",
    "......................441.4334321.441.......................",
    "......................443143451214441.......................",
    ".....................44114345541214411......................",
    ".....................44541455554145511......................",
    ".....................45554444443315541......................",
    ".................11..45444444443314441..44..................",
    ".................4411444444444443314314441..................",
    ".................4444444444445143314331441..................",
    ".................4434444444455513331331341..................",
    ".................4311111344444431121444421..................",
    ".................4345431444444443314455121..................",
    ".............llll4345444444444443331445121lllll.............",
    "..........lllGGGGG14444444444444333144414lllllllll..........",
    "........llGGGv1111444441333333332221444154444vvlllll........",
    "......llGGGG11554444444133333333222144331555544lllllll......",
    "....llGGGGGGG455554444413333333322214333155551llllllllll....",
    "...lgggggGGGG455555443313333333322213231555551lllllllllll...",
    "..lggggvvvvvvG4555513331113333332114222155441GGvvvvvvlllll..",
    ".kggggggggggggg45554131322112221133442134441GGGGGGlldGllllk.",
    ".kgggggggggggggg445411332221121233344413411GGGGGGGGGklllllk.",
    ".kgggggggggggggggg11144433311122333444411vGGGGGGGGGGGGGGllk.",
    ".kgggggvdGvvvgggggg454443332212233344451kkkkkkkkkkkkkkkkkkk.",
    ".kvvggggkggggggggggg4444333221223334441.....................",
    "..kggggggggggggggggvg44333321g12333231kkkk..................",
    "...kggggggggggggvvggg44333221g11122231GGGGkkkk..............",
    "....kkgggggggvvggggggg411111ggg111111GGGGGGGGvkkkk..........",
    "......kkggvvvgggggggggggvvggggggggvvggggGGGGGdGvvvkkkk......",
    "........kkgggggdGgggggggvggggggggggvgggggggGGkGGGGkk........",
    "..........kkkggkgggggggvvggggggggggvvggggggggggkkk..........",
    ".............kkkkkggggvvdGggggggggggvvggggkkkkk.............",
    "..................kkkkkkkkkkkkkkkkkkkkkkkk..................",
    "............................................................",
  ],
  [
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    ".............................4..............................",
    "............................441.............................",
    "...........................44431............................",
    ".....................41....44431....41......................",
    ".....................441..4333321..441......................",
    ".....................4441.4344121.4441......................",
    ".....................44124334512213411......................",
    ".....................44514345551214511......................",
    "....................4455414555541455511.....................",
    "....................4455544444433155511.....................",
    "................111.4444444444443314411.444.................",
    "................443144444444444433144314441.................",
    "................443344444444441433313313341.................",
    "................433344444444554133313313331.................",
    "................434111113345555412214444121.................",
    "................434554311444444331444555121.................",
    ".............lll434554434444444433144455121llll.............",
    "..........lllGGGG1454444444444443331444414llllllll..........",
    "........llGGG111144444413333333322214443154444vlllll........",
    "......llGGG1154444444441333333332221444315555544llllll......",
    "....llGGGGG4555555444431333333332221343315555551llllllll....",
    "...lgggggGGG45555544433133333333222132331555551llllllllll...",
    "..lggggvvvvvv455554133313333333322212221455441Gvvvvvvlllll..",
    ".kgggggggggggg4555413311111222221111422134441GGGGGlldGllllk.",
    ".kggggggggggggg45544113322211211333444133441GGGGGGGGklllllk.",
    ".kgggggggggggggg411113343221112233344441111GGGGGGGGGGGGGllk.",
    ".kgggggvdGvvvgggggg154443332212233344454kkkkkkkkkkkkkkkkkkk.",
    ".kvvggggkgggggggggg454433332212233334451....................",
    "..kggggggggggggggggv444333321g123333431kkk..................",
    "...kggggggggggggvvggg44333221g11122231GGGGkkkk..............",
    "....kkgggggggvvgggggg4433311ggg1122211GGGGGGGvkkkk..........",
    "......kkggvvvgggggggggg111ggggggg111ggggGGGGGdGvvvkkkk......",
    "........kkgggggdGgggggggvggggggggggvgggggggGGkGGGGkk........",
    "..........kkkggkgggggggvvggggggggggvvggggggggggkkk..........",
    ".............kkkkkggggvvdGggggggggggvvggggkkkkk.............",
    "..................kkkkkkkkkkkkkkkkkkkkkkkk..................",
    "............................................................",
  ],
  [
    "............................................................",
    "............................................................",
    "............................................................",
    "............................................................",
    ".............................4..............................",
    "............................441.............................",
    "............................441.............................",
    ".....................1.....44431.....4......................",
    ".....................41...4444431...41......................",
    "....................44411.4333321.44441.....................",
    "....................4443343344122144441.....................",
    "....................4411243455412134411.....................",
    "....................4454133455512245511.....................",
    "....................4455414555541455511.....................",
    "....................4554444444433144541.....................",
    "..............4111114444444444443314431444441...............",
    "...............44422444444444444331443133441................",
    "...............44334444444444444333143313341................",
    "...............43334444144444511333143313321................",
    "...............43311114133455554122134444321................",
    "...............43345441114444443314445551221................",
    ".............lll434544334444444433144445121llll.............",
    "..........lllGGG434444444444444433314444121lllllll..........",
    "........llGGG111114444414444444433314443144444vlllll........",
    "......llGG111444444444413333333322214443155555444lllll......",
    "....llGGG45555555544443133333333222134331555555551llllll....",
    "...lgggggG455555554443313333333322213333155555551llllllll...",
    "..lggggvvvv4555555443331333333332221322315555441vvvvvlllll..",
    ".kgggggggggg45555441331111122222111142214444441GGGlldGllllk.",
    ".kggggggggggg455544411322211121123334413334441GGGGGGklllllk.",
    ".kgggggggggggg4414441332221112122333444333111GGGGGGGGGGGllk.",
    ".kgggggvdGvvvgggg1114443332212122333445411kkkkkkkkkkkkkkkkk.",
    ".kvvggggkgggggggggg154433332212233334454....................",
    "..kgggggggggggggggg454433332212233334451kk..................",
    "...kggggggggggggvvgg4443333221112222331GGGkkkk..............",
    "....kkgggggggvvgggggg44333311g11222231GGGGGGGvkkkk..........",
    "......kkggvvvggggggggg41111ggggg11111gggGGGGGdGvvvkkkk......",
    "........kkgggggdGgggggggvggggggggggvgggggggGGkGGGGkk........",
    "..........kkkggkgggggggvvggggggggggvvggggggggggkkk..........",
    ".............kkkkkggggvvdGggggggggggvvggggkkkkk.............",
    "..................kkkkkkkkkkkkkkkkkkkkkkkk..................",
    "............................................................",
  ],
  [
    "............................................................",
    "............................................................",
    "............................................................",
    ".............................4..............................",
    "............................441.............................",
    "............................441.............................",
    "....................4......44431......4.....................",
    "....................41.....44441.....41.....................",
    "....................4411..4333321..4441.....................",
    "....................4443143334322144441.....................",
    "...................444322433451221333131....................",
    "...................434114334554122144121....................",
    "...................445541145555414455511....................",
    "...................445554444444331555411....................",
    ".............111...445444444444331444411...444..............",
    ".............444111144444444444433144314444441..............",
    "..............4442244444444444443331433133441...............",
    "..............4433344444444444443331433133341...............",
    "..............4333344441444445143331433133321...............",
    "..............4331111141334455511221444444221...............",
    "...............43455431114444443314444555121................",
    ".............ll43455443344444444331444455121lll.............",
    "..........lllGG43454444444444444333144444121llllll..........",
    "........llGG11111444444444444444333144443144444lllll........",
    "......llG11144444444444133333333222144433155555444llll......",
    "....llG415555555544444313333333322213443315555555544llll....",
    "...lgggg4555555554444331333333332221333331555555551llllll...",
    "..lggggvv45555555444333133333333222132231455555451vvvlllll..",
    ".kgggggggg445555541333311122222211112222145544411GlldGllllk.",
    ".kgggggggggg45554441311222112221133344213334441GGGGGklllllk.",
    ".kggggggggggg445444413322211121223334443333411GGGGGGGGGGllk.",
    ".kgggggvdGvvvgg11111134333221212233344411111kkkkkkkkkkkkkkk.",
    ".kvvggggkgggggggggg144433322212223334444....................",
    "..kggggggggggggggg45444333222122233344454k..................",
    "...kggggggggggggvvg454433332211123334441GGkkkk..............",
    "....kkgggggggvvggggg444333321g112222331GGGGGGvkkkk..........",
    "......kkggvvvgggggggg4433111ggg1112211ggGGGGGdGvvvkkkk......",
    "........kkgggggdGgggggg11ggggggggg11gggggggGGkGGGGkk........",
    "..........kkkggkgggggggvvggggggggggvvggggggggggkkk..........",
    ".............kkkkkggggvvdGggggggggggvvggggkkkkk.............",
    "..................kkkkkkkkkkkkkkkkkkkkkkkk..................",
    "............................................................",
  ],
];

const PAD_COLORS: Record<string, string> = {
  k: "#0F2A33", g: "#1D4647", G: "#2C6158", l: "#4A8573", v: "#397264", d: "#BFE6E4",
  S: "#FFD58A", T: "#E8925A",
};
const PETAL_PINKS = ["#8C3F74", "#C4639A", "#EC8DB6", "#F5A4C3", "#FFE3EC"];

function mix(a: string, b: string, k: number) {
  const n = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return "#" + [0, 1, 2].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * k).toString(16).padStart(2, "0")).join("");
}

function toHex6(color: string | null): string | null {
  if (!color) return null;
  const c = color.trim();
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  const rgb = c.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgb) {
    return "#" + [rgb[1], rgb[2], rgb[3]]
      .map((n) => Math.min(255, Math.max(0, Number(n))).toString(16).padStart(2, "0"))
      .join("");
  }
  const hsl = c.match(/^hsla?\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%/i);
  if (hsl) {
    const h = ((Number(hsl[1]) % 360) + 360) % 360;
    const sat = Number(hsl[2]) / 100;
    const lig = Number(hsl[3]) / 100;
    const a = sat * Math.min(lig, 1 - lig);
    const f = (n: number) => {
      const k = (n + h / 30) % 12;
      const val = lig - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
      return Math.round(255 * val).toString(16).padStart(2, "0");
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  }
  return null;
}

function makeLotus(frame: number, color: string | null) {
  const hex = toHex6(color);
  const petals = hex
    ? [mix(hex, "#24103A", 0.55), mix(hex, "#3A1A52", 0.28), hex, mix(hex, "#FFFFFF", 0.3), mix(hex, "#FFFFFF", 0.75)]
    : PETAL_PINKS;
  const [img, c] = makeCanvas(60, 42);
  LOTUS_FRAMES[frame].forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const col = petals[Number(ch) - 1] ?? PAD_COLORS[ch];
      if (col) box(c, col, x, y);
    }
  });
  return img;
}

function drawLotus(c: Ctx, img: HTMLCanvasElement, x: number, y: number, size: number, lit: number, t: number) {
  const w = Math.round(60 * size);
  const h = Math.round(42 * size);
  const left = Math.round(x - w / 2);
  const top = Math.round(y - 30 * size);
  c.imageSmoothingEnabled = false;
  c.save();
  c.globalAlpha = 0.2;
  c.translate(left + Math.round(Math.sin(t * 2 + x)), top + h * 1.72);
  c.scale(1, -0.65);
  c.drawImage(img, 0, 0, w, h);
  c.restore();
  blob(c, "rgba(4,7,24,0.5)", x, y + 4 * size, 31 * size, 9 * size);
  const ring = 33 * size + Math.sin(t * 1.4 + x) * 2;
  box(c, "rgba(190,180,240,0.35)", x - ring - 3, y + 6, 7, 1);
  box(c, "rgba(190,180,240,0.35)", x + ring - 3, y + 6, 7, 1);
  glow(c, x, y - 12 * size, 34 * size, "255,175,215", 0.16 + lit * 0.3);
  c.drawImage(img, left, top - Math.round(lit * 2), w, h);
}

const BLOOM_SECONDS = 2.4;

function bloomFrame(age: number, i: number) {
  const u = Math.min(1, Math.max(0, (age - 0.3 - i * 0.18) / BLOOM_SECONDS));
  return Math.round(u * u * (3 - 2 * u) * (LOTUS_FRAMES.length - 1));
}

const LOTUS_SPOTS = [
  { rx: 0.09, ry: 0.73 }, { rx: 0.22, ry: 0.825 }, { rx: 0.35, ry: 0.745 }, { rx: 0.5, ry: 0.83 },
  { rx: 0.65, ry: 0.745 }, { rx: 0.78, ry: 0.825 }, { rx: 0.91, ry: 0.73 }, { rx: 0.50, ry: 0.71 },
];
const PHONE_SPOTS = [
  { rx: 0.2, ry: 0.68 }, { rx: 0.5, ry: 0.69 }, { rx: 0.8, ry: 0.68 }, { rx: 0.33, ry: 0.76 },
  { rx: 0.67, ry: 0.76 }, { rx: 0.25, ry: 0.845 }, { rx: 0.50, ry: 0.855 }, { rx: 0.75, ry: 0.845 },
];
const ROUTES = [
  { name: "Goals", href: "/goals" },
  { name: "Study Hub", href: "/study" },
  { name: "Planner", href: "/planner" },
  { name: "Habits", href: "/habits" },
  { name: "Health", href: "/gym" },
  { name: "My Resources", href: "/resources" },
  { name: "Journal", href: "/journal" },
  { name: "Meetings", href: "/meetings" },
];

export default function SakuraTwilightCanvas({ backgroundOnly = false }: { backgroundOnly?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const spotsRef = useRef<{ rx: number; ry: number }[] | null>(null);
  const shownRef = useRef<{ rx: number; ry: number }[]>(LOTUS_SPOTS);
  const hoveredRef = useRef<number | null>(null);
  const moveModeRef = useRef(false);
  const dragRef = useRef<number | null>(null);
  const movedRef = useRef(false);
  const redrawRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const main = canvas.getContext("2d")!;
    const [px, ctx] = makeCanvas(1, PX_H);
    const scene = createSakuraScene();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let theme: KoiThemeConfig = loadKoiTheme() ?? DEFAULT_KOI_THEME;
    const sprites: { key: string; img: HTMLCanvasElement }[] = [];
    const lit = ROUTES.map(() => 0);
    let bloomStart = performance.now();
    let raf = 0;
    let last = 0;
    let sceneW = 0;
    let width = 0;
    let height = 0;

    try {
      const saved = JSON.parse(window.localStorage.getItem("planner2027_lotus_spots_v2") ?? "null");
      if (Array.isArray(saved) && saved.length === ROUTES.length) spotsRef.current = saved;
    } catch {}

    const drawLotuses = (t: number, dt: number) => {
      if (backgroundOnly) return;
      const scale = PX_H / height;
      const size = Math.max(0.5, Math.min(1, width / 1000));
      shownRef.current = spotsRef.current ?? (width < 600 ? PHONE_SPOTS : LOTUS_SPOTS);
      shownRef.current.forEach((spot, i) => {
        const color = theme.mode === "default" ? null : resolveKoiColor(theme, i, t);
        const frame = still ? LOTUS_FRAMES.length - 1 : bloomFrame(t - bloomStart / 1000, i);
        const key = `${color ?? "scene"}-${frame}`;
        if (sprites[i]?.key !== key) sprites[i] = { key, img: makeLotus(frame, color) };
        lit[i] += ((hoveredRef.current === i || dragRef.current === i ? 1 : 0) - lit[i]) * Math.min(1, dt * 8);

        const padX = Math.min(72, width * 0.13);
        const x = Math.min(width - padX, Math.max(padX, width * spot.rx));
        const y = Math.min(height - 112, Math.max(height * 0.66, height * spot.ry)) + Math.sin(t * 1.4 + i * 1.3) * 2;
        drawLotus(ctx, sprites[i].img, x * scale, y * scale, size, lit[i], t);

        const button = buttonRefs.current[i];
        if (button) {
          button.style.display = "flex";
          button.style.left = `${x}px`;
          button.style.top = `${y - (30 * size) / scale}px`;
          button.style.width = `${(60 * size) / scale}px`;
          button.style.height = `${(42 * size) / scale + 28}px`;
        }
        const dot = dotRefs.current[i];
        if (dot) dot.style.backgroundColor = color ?? "#F5A4C3";
      });
    };

    const draw = (now: number) => {
      const dt = last ? Math.min(0.05, Math.max(0, now - last) / 1000) : 0;
      last = now;
      scene.render(ctx, now / 1000, dt, () => drawLotuses(now / 1000, still ? 1 : dt));
      main.imageSmoothingEnabled = false;
      main.drawImage(px, 0, 0, sceneW, height);
    };
    const loop = (now: number) => {
      draw(now);
      raf = requestAnimationFrame(loop);
    };
    redrawRef.current = () => {
      if (still) draw(performance.now());
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      width = rect.width;
      const nextH = rect.height;
      const nextSceneW = Math.max(width, window.innerWidth);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.floor(nextSceneW * dpr);
      const targetH = Math.floor(nextH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH || nextSceneW !== sceneW || nextH !== height) {
        height = nextH;
        sceneW = nextSceneW;
        canvas.width = targetW;
        canvas.height = targetH;
        canvas.style.width = `${sceneW}px`;
        canvas.style.height = `${height}px`;
        main.setTransform(dpr, 0, 0, dpr, 0, 0);
        px.width = Math.max(170, Math.round((PX_H * sceneW) / height));
      }
      scene.resize(px.width, Math.round(px.width * Math.min(1, width / sceneW)));
      if (still) draw(performance.now());
    };

    const onTheme = (e: Event) => {
      theme = (e as CustomEvent<KoiThemeConfig>).detail || loadKoiTheme();
      bloomStart = performance.now();
      redrawRef.current();
    };
    const onMoveMode = (e: Event) => {
      moveModeRef.current = Boolean((e as CustomEvent<boolean>).detail);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    window.addEventListener("resize", resize);
    window.addEventListener("koi:theme-updated", onTheme);
    window.addEventListener("garden:move-mode", onMoveMode);
    resize();
    if (!still) raf = requestAnimationFrame(loop);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("koi:theme-updated", onTheme);
      window.removeEventListener("garden:move-mode", onMoveMode);
      cancelAnimationFrame(raf);
    };
  }, [backgroundOnly]);

  const startDrag = (i: number) => (e: React.PointerEvent<HTMLButtonElement>) => {
    movedRef.current = false;
    if (!moveModeRef.current) return;
    dragRef.current = i;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const drag = (e: React.PointerEvent<HTMLButtonElement>) => {
    const i = dragRef.current;
    const rect = containerRef.current?.getBoundingClientRect();
    if (i === null || !rect) return;
    movedRef.current = true;
    spotsRef.current = shownRef.current.map((s, n) =>
      n === i
        ? {
            rx: Math.min(0.94, Math.max(0.06, (e.clientX - rect.left) / rect.width)),
            ry: Math.min(0.9, Math.max(0.66, (e.clientY - rect.top) / rect.height)),
          }
        : s
    );
    shownRef.current = spotsRef.current;
    redrawRef.current();
  };

  const endDrag = () => {
    if (dragRef.current === null) return;
    dragRef.current = null;
    if (spotsRef.current) window.localStorage.setItem("planner2027_lotus_spots_v2", JSON.stringify(spotsRef.current));
  };

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ imageRendering: "pixelated" }}
        className="fixed inset-0 block z-0 pointer-events-none"
      />
      {!backgroundOnly &&
        ROUTES.map((route, i) => (
          <button
            key={route.href}
            ref={(el) => { buttonRefs.current[i] = el; }}
            type="button"
            style={{ display: "none" }}
            className="absolute z-20 -translate-x-1/2 flex-col items-center justify-end cursor-pointer select-none touch-none"
            onPointerEnter={() => { hoveredRef.current = i; redrawRef.current(); }}
            onPointerLeave={() => { hoveredRef.current = null; redrawRef.current(); }}
            onPointerDown={startDrag(i)}
            onPointerMove={drag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onClick={() => {
              if (!moveModeRef.current && !movedRef.current) router.push(route.href);
              movedRef.current = false;
            }}
          >
            <span
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-pink-200/40 bg-[#231538]/80 px-2.5 py-1 text-[11px] font-medium text-pink-50 sm:text-xs ${pathname === route.href ? "ring-1 ring-white/85" : ""}`}
            >
              <span ref={(el) => { dotRefs.current[i] = el; }} className="w-1.5 h-1.5 rounded-full bg-[#F5A4C3]" />
              {route.name}
            </span>
          </button>
        ))}
    </div>
  );
}
