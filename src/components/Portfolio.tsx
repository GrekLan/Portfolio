"use client";

import dynamic from "next/dynamic";
import { AppProvider, useApp } from "@/context/AppProvider";
import { BottomBar } from "./BottomBar";
import { VoidField } from "./VoidField";
import { ChapterRail } from "./ChapterRail";
import { CommandPalette } from "./CommandPalette";
import { Cursor } from "./Cursor";
import { Footer } from "./Footer";
import { Nav } from "./Nav";
import { RollButton } from "./RollButton";
import { Hero } from "./hero/Hero";
import { EnterGate } from "./intro/EnterGate";
import { About } from "./sections/About";
import { Leadership } from "./sections/Leadership";
import { Missions } from "./sections/Missions";
import { Rankings } from "./sections/Rankings";
import { Vow } from "./sections/Vow";
import { SukunaZone } from "./zone/SukunaZone";

// The two domain sequences (video, masks, audio sync) only load when they play.
const GojoSequence = dynamic(() => import("./intro/GojoSequence").then((m) => m.GojoSequence), { ssr: false });
const SukunaSequence = dynamic(() => import("./domain/SukunaSequence").then((m) => m.SukunaSequence), { ssr: false });

/** Isolated consumer so stage changes don't re-render the whole page tree. */
function Sequences() {
  const { stage, shrineOpen } = useApp();
  return (
    <>
      {stage === "gojo" && <GojoSequence />}
      {shrineOpen && <SukunaSequence />}
    </>
  );
}

function Shell() {
  return (
    <>
      <VoidField />
      <Nav />
      <ChapterRail />
      <main id="main" className="relative z-10">
        <Hero />
        <About />
        <Missions />
        <SukunaZone />
        <Rankings />
        <Leadership />
        <Vow />
      </main>
      <Footer />
      <BottomBar />
      <RollButton />
      <CommandPalette />
      <Cursor />
      <EnterGate />
      <Sequences />
    </>
  );
}

export function Portfolio() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
