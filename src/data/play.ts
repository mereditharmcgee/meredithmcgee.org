// Side Quests, the page at /play for the games and quizzes. "Side Quests" is
// a working name: change PLAY.name and the page title and label follow.
// Each card's title and blurb come from that project's own wording, so the
// two never drift apart. To add a project, add an entry to QUESTS.
import fullstack from './fullstack.json';
import { ROSEDLE } from './rosedle';

export const PLAY = {
	name: 'Side Quests',
	headline: 'The stuff I make for fun.',
	lede: 'Games and quizzes I built because I couldn’t stop thinking about them, mostly for my family. New ones land here when the next idea won’t leave me alone.',
	description: 'Games and quizzes Meredith McGee made for fun.',
};

// The home-screen app (phase 3). Placeholders for Meredith to rewrite. On
// iPhone each home-screen app keeps its own saves, which is why the welcome
// asks for a code.
export const PLAY_APP = {
	installHeading: 'Make it an app',
	iphone: 'On iPhone, open this page in Safari, tap the Share button, then Add to Home Screen.',
	android: 'On Android, tap the three dots in Chrome, then Add to Home screen or Install app.',
	note: 'Rosedle and The Full Stack are inside it too. On iPhone the app keeps its own saves, so enter your code in the app to bring your person and your streak along.',
	welcome: 'Opening the app for the first time? Bring your person and your Rosedle streak along with your code. Already playing? Your code is on the Rosedle family board in Safari. Don’t make a new profile or you’ll end up with two.',
	useCode: 'Use my code',
	notNow: 'Not now',
};

// The picture at the top of each card, drawn in CSS (src/styles/play.css).
export type QuestArt = 'rosedle' | 'stack';

export interface Quest {
	title: string;
	blurb: string;
	label: string;
	action: string;
	href: string;
	art: QuestArt;
}

export const QUESTS: Quest[] = [
	{
		title: ROSEDLE.name,
		blurb: ROSEDLE.description,
		label: 'Daily word game',
		action: 'Play today’s word',
		href: '/rosedle/',
		art: 'rosedle',
	},
	{
		title: String(fullstack.UI.title),
		blurb: String(fullstack.UI.lead),
		label: 'Personality quiz',
		action: 'Take the quiz',
		href: '/personality/',
		art: 'stack',
	},
];
