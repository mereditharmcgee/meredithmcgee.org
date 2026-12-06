// Side Quests profiles: the wording on the signed-in home, the sign-up,
// the profile page and the code screen at /play. Every line here is a
// placeholder for Meredith to rewrite. Words in {braces} are filled in.
// The avatar maker's own wording is in src/data/avatar.ts.
export const PROFILE = {
	// Signed out: the extra card beside the games.
	makeCard: {
		label: 'Your profile',
		title: 'Make your person',
		blurb: 'One profile for everything here. Your person shows up on the Rosedle board and at the top of this page.',
		action: 'Make your profile',
	},

	// Signed in.
	hello: 'Hi, {name}',
	streak: 'Rosedle streak: {n}',
	streakDays: '{n} days',
	streakDay: '1 day',
	yourProfile: 'Your profile',
	todayHeading: 'Today in the family',
	todayLine: '{played} of {players} have played Rosedle No. {day}.',
	todayNone: 'Nobody has played Rosedle No. {day} yet.',
	playedToday: '{name}, played today',
	notToday: '{name}, not yet today',
	rosedleWon: 'You solved No. {day} in {n}',
	rosedleLost: 'No. {day} got you today',
	rosedlePlaying: 'Finish No. {day}',
	offline: 'Couldn’t reach the family board just now. Your person is saved on this phone.',
	unavailable: 'Profiles aren’t switched on yet. Check back soon.',

	// Making a profile.
	joinHeading: 'Make your profile',
	joinIntro: 'One profile for everything here. Your person shows up on the Rosedle board and at the top of this page.',
	haveCode: 'Already on the Rosedle family board?',
	codeLabel: 'Your code',
	useCode: 'Use my code',
	codeKeeps: 'Your streak, stats and trophies come with you.',
	or: 'or',
	nameLabel: 'Your first name',
	next: 'Next: make your person',
	badCode: 'That code didn’t match anyone. Check it and try again.',
	joinFailed: 'Couldn’t save right now. Check your connection and try again.',
	checking: 'Checking',
	// Shown once the new profile is saved. {code} is the new code.
	welcome: 'You’re in. Your code is {code}. Keep it somewhere safe: it’s how your profile gets to another phone.',

	// The profile page.
	back: 'Back to Side Quests',
	since: 'Playing Rosedle since No. {n}',
	noRosedle: 'Hasn’t played Rosedle yet.',
	stats: { played: 'Played', winPct: 'Win %', streak: 'Streak', best: 'Best' },
	badges: 'Badges and trophies',
	noBadges: 'No badges yet.',
	changeLook: 'Change my look',
	myCode: 'My code',
	notFound: 'Couldn’t find that profile.',
	loading: 'Loading',
	// {name} is filled in. Read by screen readers.
	personOf: '{name}’s person: {desc}',

	// Your code and this phone.
	codeHeading: 'Your code',
	copy: 'Copy my code',
	copied: 'Copied',
	newPhone: 'On a new phone, or in the app?',
	newPhoneText: 'Enter this code there and everything comes with you: your person, your streak, your stats.',
	changeName: 'Change my name',
	saveName: 'Save name',
	nameSaved: 'Name saved.',
	nameFailed: 'Couldn’t change your name right now. Try again in a bit.',
	signOut: 'Sign out on this phone',
	signOutNote: 'Signing out keeps everything saved. Your code brings it back.',
	// {code} is the code.
	signedOut: 'Signed out here. Your code {code} still works if you want back in.',
	lookSaved: 'Your person is saved.',

	// The Full Stack card on a profile. A card there is the same card a share
	// link shows; the answers behind it stay on the phone.
	cardHeading: 'Full Stack card',
	cardSwitch: 'Show my Full Stack card',
	cardSame: 'It’s the same card a share link shows. Your answers stay on this phone.',
	cardOn: 'Your card is on your profile.',
	cardOff: 'Your card is off your profile.',
	cardFailed: 'Couldn’t reach the family board just now. Try again in a bit.',
	cardNudge: 'Took The Full Stack on this phone? Open it once to bring your card here.',
	cardNudgeLink: 'Open The Full Stack',
	seeCard: 'See the whole card',
	// On the home page's Full Stack card. {title} is like "The Driven Builder".
	fullStackYours: 'Your card: {title}',
	lookFailed: 'Couldn’t save your person right now. It’s kept on this phone, and it’ll try again next time.',
};
