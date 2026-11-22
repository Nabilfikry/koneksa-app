<script lang="ts">
	import KoneksaLogo from '$lib/components/KoneksaLogo.svelte';
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div class="relative flex min-h-screen flex-col items-center justify-center bg-muted/20 px-4 py-12">
	<!-- Top decorative gradient line -->
	<div
		class="fixed top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-indigo-600 via-cyan-500 to-indigo-600"
	></div>

	<!-- Logo Header -->
	<div class="mb-8 text-center">
		<a href="/" class="inline-block transition-transform hover:scale-105">
			<KoneksaLogo size="lg" />
		</a>
		<p class="mt-2 text-xs text-muted-foreground">
			Platform Kolaborasi Terintegrasi UMKM, Mitra Industri & Pemda
		</p>
	</div>

	<!-- Auth Card Container -->
	<div class="w-full max-w-md">
		{@render children()}
	</div>

	<!-- Footer Link -->
	<div class="mt-8 text-center text-xs text-muted-foreground">
		<a href="/" class="hover:text-foreground hover:underline">← Kembali ke Beranda Utama</a>
	</div>
</div>
