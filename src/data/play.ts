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
