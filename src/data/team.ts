import zoeyerinbauer from "../assets/images/team/zoeyerinbauer.webp";
import caroberrie from "../assets/images/team/caroberrie.webp";
import vinnyqf from "../assets/images/team/vinnyqf.jpg";
import azdanov from "../assets/images/team/azdanov.webp";
import sirlucjan from "../assets/images/team/sirlucjan.webp";
import vilda from "../assets/images/team/vilda.webp";
import sim from "../assets/images/team/sim.webp";
import tre from "../assets/images/team/treshaun.webp";
import type { ImageMetadata } from "astro";

export interface TeamContact {
  label: string;
  text: string;
  url?: string;
}

export interface TeamMember {
  name: string;
  role: string;
  bio: string;
  imageSrc: ImageMetadata;
  imageAlt: string;
  contacts: TeamContact[];
}

export const teamMembers: TeamMember[] = [
  {
    name: "Zoey Erin Bauer",
    role: "Co-Founder",
    bio: ".Net Architect with a goal of making Linux more accessible for everyone.",
    imageSrc: zoeyerinbauer,
    imageAlt: "Zoey Erin Bauer's profile picture.",
    contacts: [
      {
        label: "Github",
        text: "ZoeyErinBauer",
        url: "https://github.com/ZoeyErinBauer",
      },
      {
        label: "Bluesky",
        text: "zoeyerinbauer.bsky.social",
        url: "https://bsky.app/profile/zoeyerinbauer.bsky.social",
      },
      { label: "Fluxer", text: "zoeybear#0000" },
    ],
  },
  {
    name: "Caroline Snyder",
    role: "Co-Founder",
    bio: "Trying to make the world a bit better. Software developer as day job. Coding as hobby from time to time.",
    imageSrc: caroberrie,
    imageAlt: "Caroline Snyder's profile picture.",
    contacts: [
      {
        label: "Github",
        text: "caroberrie",
        url: "https://github.com/caroberrie",
      },
      {
        label: "Bluesky",
        text: "caroberrie.bsky.social",
        url: "https://bsky.app/profile/caroberrie.bsky.social",
      },
      { label: "Fluxer", text: "caro#0001" },
    ],
  },
  {
    name: "Anton Ždanov",
    role: "Co-Founder",
    bio: "Just a Full Stack Developer who works with all sorts of technologies.",
    imageSrc: azdanov,
    imageAlt: "Anton Ždanov's profile picture.",
    contacts: [
      { label: "Github", text: "azdanov", url: "https://github.com/azdanov" },
      {
        label: "Website",
        text: "azdanov.dev",
        url: "https://www.azdanov.dev/",
      },
    ],
  },
  {
    name: "Vinícius Fonseca",
    role: "Maintainer",
    bio: "Computer Engineer (CE) and open source contributor.",
    imageSrc: vinnyqf,
    imageAlt: "Vinícius Fonseca's profile picture.",
    contacts: [
      { label: "Github", text: "VinnyQF", url: "https://github.com/VinnyQF" },
      {
        label: "Website",
        text: "vinnyqf.com.br",
        url: "https://www.vinnyqf.com.br",
      },
    ],
  },
  {
    name: "Piotr Górski",
    role: "Maintainer",
    bio: "Kernel developer for Devario, sched-ext contributor, package maintainer, lecturer from Poland.",
    imageSrc: sirlucjan,
    imageAlt: "Piotr Górski's profile picture.",
    contacts: [
      {
        label: "Github",
        text: "sirlucjan",
        url: "https://github.com/sirlucjan",
      },
    ],
  },
  {
    name: "Vědomil Vildomec",
    role: "Maintainer",
    bio: "Cybersecurity specialist who likes contributing to open-source projects, which I find valuable for myself and others.",
    imageSrc: vilda,
    imageAlt: "Vědomil Vildomec's profile picture.",
    contacts: [
      {
        label: "Website",
        text: "vildavedo",
        url: "https://publish.obsidian.md/vildavedo/home",
      },
    ],
  },
  {
    name: "Simen Gravdal",
    role: "Maintainer",
    bio: "Hardware expert with an eye for details",
    imageSrc: sim,
    imageAlt: "Simen Gravdal's profile picture.",
    contacts: [
      {
        label: "Github",
        text: "simiscoool-afk",
        url: "https://github.com/simiscoool-afk",
      },
    ],
  },
  {
    name: "Rani Charradi",
    role: "Maintainer",
    bio: "Computer Science Engineer (CSE) who thrives on open source code.",
    imageSrc: tre,
    imageAlt: "Rani Charradi's profile picture.",
    contacts: [
      {
        label: "Github",
        text: "treshaun",
        url: "https://github.com/treshaun",
      },
    ],
  },
];
