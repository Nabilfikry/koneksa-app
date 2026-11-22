<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import {
		Card,
		CardHeader,
		CardTitle,
		CardDescription,
		CardContent,
		CardFooter
	} from '$lib/components/ui/card';
	import { toast } from 'svelte-sonner';

	let email = $state('');
	let password = $state('');
	let loading = $state(false);

	function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		loading = true;
		setTimeout(() => {
			loading = false;
			toast.info('Fitur login autentikasi Better Auth akan diaktifkan setelah database siap.');
		}, 600);
	}
</script>

<Card class="rounded-2xl border border-border/80 bg-card shadow-md">
	<CardHeader class="space-y-1">
		<CardTitle class="text-xl font-bold">Masuk ke KONEKSA</CardTitle>
		<CardDescription class="text-xs">
			Masukkan email dan password akun terdaftar Anda
		</CardDescription>
	</CardHeader>

	<form onsubmit={handleSubmit}>
		<CardContent class="space-y-4">
			<div class="space-y-2">
				<label for="email" class="text-xs font-semibold text-foreground">Email</label>
				<Input
					id="email"
					type="email"
					placeholder="nama@organisasi.id"
					bind:value={email}
					required
					autocomplete="email"
				/>
			</div>

			<div class="space-y-2">
				<div class="flex items-center justify-between">
					<label for="password" class="text-xs font-semibold text-foreground">Password</label>
					<a href="/login" class="text-xs text-indigo-600 hover:underline">Lupa password?</a>
				</div>
				<Input
					id="password"
					type="password"
					placeholder="••••••••"
					bind:value={password}
					required
					autocomplete="current-password"
				/>
			</div>
		</CardContent>

		<CardFooter class="flex flex-col gap-3 pt-2">
			<Button
				type="submit"
				class="w-full bg-indigo-600 text-white hover:bg-indigo-700"
				disabled={loading}
			>
				{loading ? 'Memproses...' : 'Masuk'}
			</Button>

			<div class="pt-1 text-center text-xs text-muted-foreground">
				Belum memiliki akun?{' '}
				<a href="/register" class="font-semibold text-indigo-600 hover:underline">
					Daftar sekarang
				</a>
			</div>
		</CardFooter>
	</form>
</Card>
