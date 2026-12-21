// Rosedle, the word game at /rosedle. All of the page's wording lives
// here, so it can be changed without touching the game code. The daily
// answers are in rosedle-answers.ts.
//
// The guess list (rosedle-words.txt) is the five-letter words from the
// word-list package by Sindre Sorhus, MIT license.

// The home word. Rosedle was AROSE every day while it was being tried out,
// and once the daily answers run out, every day is AROSE again.
export const ANSWER = 'arose';

// Puzzle No. 1. The number on the page counts up one a day from here, at
// midnight wherever the player is.
export const LAUNCH_DATE = '2026-11-27';

export type Mark = 'correct' | 'present' | 'absent';

export const ROSEDLE = {
	name: 'Rosedle',
	description: 'Guess the five-letter word in six tries. A new Rosedle every day.',

	help: {
		heading: 'How to play',
		intro: 'Guess the word in six tries. Each guess has to be a real five-letter word.',
		lead: 'After each guess, the tiles change color to show how close you got.',
		examples: [
			{ word: 'bloom', index: 2, mark: 'correct' as Mark, text: 'O is in the word and in the right spot.' },
			{ word: 'thorn', index: 3, mark: 'present' as Mark, text: 'R is in the word, but in a different spot.' },
			{ word: 'petal', index: 4, mark: 'absent' as Mark, text: 'L is not in the word at all.' },
		],
		tap: 'Tap any box in your row to choose where the next letter goes. Press and hold delete to clear a row fast.',
		missed: 'Missed a day? Open your stats and tap Play a day you missed. It’s just for fun and won’t change your streak.',
		outro: 'A new Rosedle comes out every day at midnight.',
	},

	messages: {
		notEnough: 'Not enough letters',
		notAWord: 'Not in the word list',
		// One line per number of guesses, first try to sixth.
		wins: [
			'First try?! Go Birds!',
			'Two! Straight up the Rocky steps.',
			'Three. Solid as a corner store hoagie.',
			'Four. You got the jawn.',
			'Five. Slower than the Schuylkill at rush hour.',
			'Six. Walk-off win, Phillies style.',
		],
		// {word} becomes the day's answer.
		lose: 'The word was {word}. Go Birds anyway.',
	},

	stats: {
		heading: 'Your stats',
		played: 'Played',
		winPct: 'Win %',
		streak: 'Current streak',
		maxStreak: 'Max streak',
		distribution: 'Guess distribution',
		next: 'Next Rosedle in',
		tease: 'Tomorrow’s word is a mystery.',
		// Shown in the stats after a loss, so the word doesn't vanish with the message. {word} is filled in.
		lostWord: 'Today’s word was {word}.',
		share: 'Share',
		copied: 'Copied your results',
		copyFailed: 'Couldn’t copy automatically. Here’s the text to copy.',
	},

	// The shared result. Each guess becomes a row of these.
	share: {
		url: 'meredithmcgee.org/rosedle',
		emoji: { correct: '🌹', present: '🌼', absent: '⬜' } as Record<Mark, string>,
	},

	// The Family board tab in the stats window. Only shows once the Supabase
	// project in consts.ts is filled in.
	family: {
		tabYou: 'Your stats',
		tabFamily: 'Family board',
		heading: 'Family board',
		intro: 'See how everyone did today, and keep your streak on every phone or computer you play on.',
		nameLabel: 'Your name',
		join: 'Join',
		haveCode: 'Already joined on another phone or computer? Enter your code.',
		codeLabel: 'Your code',
		useCode: 'Use code',
		columns: { name: 'Name', today: 'Today', streak: 'Streak', winPct: 'Win %', avg: 'Avg', games: 'Games', points: 'Points', days: 'Days' },
		// The switch between the boards.
		viewsLabel: 'Which board',
		views: { today: 'Today', week: 'Week', month: 'Month', all: 'All time', words: 'Words' },
		// Players are ranked on the all-time board once they've played this many games.
		minGames: 3,
		// {n} becomes minGames.
		allNote: 'Ranked by average guesses per game, with a loss counting as 7. You’re ranked once you’ve played {n} games. Tap a column to sort by it.',
		// The line above the board. {played}, {players}, {games} and {avg} are filled in.
		totals: '{played} of {players} have played today. {games} games so far, and the family average is {avg}.',
		yesterday: 'Yesterday: No. {n}, {word}',
		yesterdaySummary: '{solved} of {played} solved it. Family average {avg}.',
		yesterdayNone: 'Yesterday’s podium shows up here once a whole day has been saved.',
		places: ['1st', '2nd', '3rd'],
		weekLabel: 'Week of {date}',
		pointsNote: 'A first-try win is worth 6 points, down to 1 for a sixth-guess win, and a loss is 0. The week starts over every Monday.',
		monthNote: 'Same points as the week. The month starts over on the 1st.',
		// {names} and {points} are filled in.
		lastWeek: 'Last week’s winner: {names} with {points} points.',
		lastMonth: 'Last month’s winner: {names} with {points} points.',
		// Trophies for the winner of each finished week and month. The latest
		// winner's trophy sits next to their name on every board.
		trophies: { week: '🏆', month: '👑', weekTitle: 'Last week’s winner', monthTitle: 'Last month’s winner' },
		trophyCase: 'Trophy case',
		// {when}, {names} and {points} are filled in.
		trophyLine: '{when}: {names}, {points} points',
		periodEmpty: 'No results saved for this stretch yet.',
		records: { heading: 'Family records', firstTry: 'First-try club', streak: 'Longest streak', games: 'Most games', clutch: 'Sixth-guess saves' },
		wordsToughest: 'Toughest so far: {word}, average {avg}',
		wordsEasiest: 'Easiest so far: {word}, average {avg}',
		wordLine: '{solved} of {played} solved it, average {avg}',
		wordBest: 'Best: {names} in {n}',
		wordsEmpty: 'Word recaps show up here after each day ends.',
		back: 'Back to the board',
		// Side Quests profiles. A placeholder for Meredith to rewrite. {name} is filled in.
		profileLink: 'See {name}’s profile',
		card: {
			games: 'Games',
			winPct: 'Win %',
			avg: 'Avg',
			streak: 'Streak',
			best: 'Best streak',
			guesses: 'Guesses',
			badges: 'Badges',
			noBadges: 'No badges yet.',
			trendHeading: 'Lately',
			trend: 'Last {n} games: average {recent}, against {all} all time.',
			trendSoon: 'Trends show up after a few more saved days.',
			versus: 'Head to head',
			h2h: 'Over {n} days you both played: you won {w}, {name} won {l}, and {t} tied.',
			h2hNone: 'You and {name} haven’t finished the same day yet.',
		},
		badges: {
			firstTry: { label: 'First try', text: 'Solved one in a single guess' },
			clutch: { label: 'Clutch', text: 'Solved one on the sixth guess' },
			hotStreak: { label: 'Hot streak', text: 'Won 7 days in a row' },
			perfectWeek: { label: 'Perfect week', text: 'Won every day from Monday to Sunday' },
			regular: { label: 'Regular', text: 'Played 30 games' },
			weeklyChamp: { label: '🏆 Weekly champ', text: 'Won a week' },
			monthlyChamp: { label: '👑 Monthly champ', text: 'Won a month' },
		},
		you: 'you',
		notYet: 'Not yet',
		empty: 'Nobody has joined yet.',
		yourCode: 'Your code',
		codeHelp: 'Enter this code in Rosedle on another phone or computer to keep the same streak there. Keep it to yourself, since anyone with it can play as you.',
		copy: 'Copy',
		copied: 'Copied',
		leave: 'Sign out on this device',
		nudge: 'See how the family did',
		loading: 'Loading the family board',
		joining: 'Joining',
		joinFailed: 'Couldn’t join right now. Check your connection and try again.',
		badCode: 'That code didn’t match anyone. Check it and try again.',
		offline: 'Couldn’t load the family board right now. Your game still saves on this device.',
		// {code} becomes the player's code.
		signedOut: 'Signed out here. Your code {code} still works if you want back in.',
	},

	// Your word garden: every word you've played. Solved ones bloom; missed
	// ones are the ones that got away.
	garden: {
		open: 'Your word garden',
		heading: 'Your word garden',
		intro: 'Every word you’ve played. The ones you solved are in bloom.',
		bloom: 'In bloom 🌹',
		away: 'The ones that got away 🎣',
		// Marks a word played later through Past puzzles.
		late: 'caught up',
		// {word}, {n}, {b} and {avg} are filled in.
		best: 'Your best: {word} in {n}',
		trouble: 'Gave you the most trouble: {word}',
		beat: 'You beat the family average on {b} of {n} words.',
		familyToughest: 'The family’s toughest so far: {word}, average {avg}',
		empty: 'Your garden fills in as you play. Come back after today’s word.',
		catchUp: 'Missed a day? Play it in Past puzzles.',
	},

	// Catching up on a day you missed. It never counts toward stats, streaks
	// or the family board.
	practice: {
		open: 'Play a day you missed',
		heading: 'Past puzzles',
		intro: 'Play any day you missed, just for fun. It won’t change your stats, your streak or the family board.',
		// {n} is the puzzle number.
		item: 'No. {n}',
		// {result} is like 4/6 or X/6.
		played: 'Played, {result}',
		practiced: 'Caught up, {result}',
		started: 'Started',
		// {n} and {date} are filled in.
		banner: 'Catching up on No. {n} from {date}. Just for fun.',
		done: 'Caught up on No. {n} from {date}.',
		back: 'Back to today',
		empty: 'No past puzzles yet. Come back tomorrow.',
	},

	// The home-screen app.
	app: {
		installHeading: 'Make it an app',
		// Rosedle is now inside the Side Quests app, so these point there. Placeholders for Meredith to rewrite.
		iphone: 'Rosedle lives in the Side Quests app now, with The Full Stack and your person. Open Side Quests, then add it to your home screen from there.',
		android: 'Already have the Rosedle app? It keeps working.',
		openSideQuests: 'Open Side Quests',
		note: 'On iPhone the app keeps its own saves, so if you’re on the family board, enter your code in the app to bring your streak along.',
		// Inside the Side Quests app, the home link at the top goes back to Side Quests and says this.
		backToSideQuests: 'Side Quests',
		welcome: 'Playing in the app for the first time? Bring your streak along with your family board code. You’ll find it on the family board in Safari. Don’t make a new profile or you’ll end up with two.',
		useCode: 'Use my code',
		notNow: 'Not now',
	},

	noscript: 'Rosedle needs JavaScript to run. Turn it on and reload the page to play.',
};
