<script lang="ts">
	import KoneksaLogo from '$lib/components/KoneksaLogo.svelte';
	import { Button } from '$lib/components/ui/button';
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
	let mobileMenuOpen = $state(false);
</script>

<div class="flex min-h-screen flex-col bg-background text-foreground">
	<!-- Navbar -->
	<header
		class="sticky top-0 z-40 w-full border-b border-border/60 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"
	>
		<div class="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6">
			<a href="/" class="flex items-center gap-2">
				<KoneksaLogo size="md" />
			</a>

			<!-- Desktop Nav -->
			<nav class="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
				<a href="/" class="transition-colors hover:text-foreground">Beranda</a>
				<a href="#ekosistem" class="transition-colors hover:text-foreground">Ekosistem Peran</a>
				<a href="#fitur" class="transition-colors hover:text-foreground">Fitur Unggulan</a>
			</nav>

			<!-- Desktop Actions -->
			<div class="hidden items-center gap-3 md:flex">
				<Button variant="ghost" size="sm" href="/login">Masuk</Button>
				<Button size="sm" href="/register" class="bg-indigo-600 text-white hover:bg-indigo-700">
					Daftar Akun
				</Button>
			</div>

			<!-- Mobile Toggle -->
			<button
				type="button"
				class="inline-flex items-center justify-center rounded-lg p-2 text-muted-foreground hover:bg-muted md:hidden"
				onclick={() => (mobileMenuOpen = !mobileMenuOpen)}
				aria-label="Toggle navigation"
			>
				<svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
					{#if mobileMenuOpen}
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M6 18L18 6M6 6l12 12"
						/>
					{:else}
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							stroke-width="2"
							d="M4 6h16M4 12h16M4 18h16"
						/>
					{/if}
				</svg>
			</button>
		</div>

		<!-- Mobile Menu -->
		{#if mobileMenuOpen}
			<div class="space-y-3 border-b border-border bg-background px-4 py-4 md:hidden">
				<a
					href="/"
					class="block py-2 text-sm font-medium text-foreground"
					onclick={() => (mobileMenuOpen = false)}
				>
					Beranda
				</a>
				<a
					href="#ekosistem"
					class="block py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
					onclick={() => (mobileMenuOpen = false)}
				>
					Ekosistem Peran
				</a>
				<a
					href="#fitur"
					class="block py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
					onclick={() => (mobileMenuOpen = false)}
				>
					Fitur Unggulan
				</a>
				<div class="flex flex-col gap-2 pt-2">
					<Button
						variant="outline"
						class="w-full"
						href="/login"
						onclick={() => (mobileMenuOpen = false)}
					>
						Masuk
					</Button>
					<Button
						class="w-full bg-indigo-600 text-white hover:bg-indigo-700"
						href="/register"
						onclick={() => (mobileMenuOpen = false)}
					>
						Daftar Akun
					</Button>
				</div>
			</div>
		{/if}
	</header>

	<!-- Main Content -->
	<main class="flex-1">
		{@render children()}
	</main>

	<!-- Footer -->
	<footer class="border-t border-border bg-muted/30 py-8 text-sm text-muted-foreground">
		<div
			class="container mx-auto flex flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6"
		>
			<div class="flex items-center gap-2">
				<KoneksaLogo size="sm" />
				<span class="text-xs">Platform Kolaborasi UMKM & Industri Daerah</span>
			</div>
			<div class="text-center text-xs sm:text-right">
				<span>Mendukung SDG 8, SDG 9, SDG 17 · Kota Bandung</span>
				<div class="mt-1 text-muted-foreground/80">
					© 2026 KONEKSA Platform. Hak Cipta Dilindungi.
				</div>
			</div>
		</div>
	</footer>
</div>
