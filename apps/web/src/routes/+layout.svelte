<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import { Toaster } from '$lib/components/ui/sonner';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>KONEKSA — Platform Kolaborasi UMKM & Industri</title>
</svelte:head>

{@render children()}
<Toaster richColors position="top-right" />
