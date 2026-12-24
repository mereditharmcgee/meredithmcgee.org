// Sends a few lines of text out of the page: the phone's share sheet on a
// touch screen, or the clipboard anywhere else.
export async function shareText(text: string): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
	if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
		try {
			await navigator.share({ text });
			return 'shared';
		} catch (err) {
			if ((err as Error).name === 'AbortError') return 'cancelled';
		}
	}
	try {
		await navigator.clipboard.writeText(text);
		return 'copied';
	} catch {
		return 'failed';
	}
}
