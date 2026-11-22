<script lang="ts">
	interface Props {
		showWordmark?: boolean;
		size?: 'sm' | 'md' | 'lg';
		class?: string;
	}

	let { showWordmark = true, size = 'md', class: className = '' }: Props = $props();
</script>

<div class="inline-flex items-center gap-2.5 font-bold tracking-tight {className}">
	<div
		class="flex items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white shadow-sm transition-transform hover:scale-105 {size ===
		'sm'
			? 'h-7 w-7'
			: size === 'lg'
				? 'h-10 w-10'
				: 'h-8 w-8'}"
	>
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2.5"
			stroke-linecap="round"
			stroke-linejoin="round"
			class="h-4/6 w-4/6"
		>
			<circle cx="12" cy="12" r="3" />
			<path d="M12 3v3" />
			<path d="M12 18v3" />
			<path d="m4.93 4.93 2.12 2.12" />
			<path d="m16.95 16.95 2.12 2.12" />
			<path d="M3 12h3" />
			<path d="M18 12h3" />
			<path d="m4.93 19.07 2.12-2.12" />
			<path d="m16.95 7.05 2.12-2.12" />
		</svg>
	</div>
	{#if showWordmark}
		<span
			class="bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text font-extrabold tracking-tight text-transparent dark:from-white dark:to-slate-300 {size ===
			'sm'
				? 'text-base'
				: size === 'lg'
					? 'text-xl'
					: 'text-lg'}"
		>
			KONEKSA
		</span>
	{/if}
</div>
