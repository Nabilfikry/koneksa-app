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

	let role = $state<'umkm' | 'mitra'>('umkm');
	let name = $state('');
	let email = $state('');
	let password = $state('');
	let loading = $state(false);

	function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		loading = true;
		setTimeout(() => {
			loading = false;
			toast.info(`Registrasi peran ${role.toUpperCase()} disiapkan untuk Better Auth hook.`);
		}, 600);
	}
</script>

<Card class="rounded-2xl border border-border/80 bg-card shadow-md">
	<CardHeader class="space-y-1">
		<CardTitle class="text-xl font-bold">Daftar Akun Baru</CardTitle>
		<CardDescription class="text-xs">
			Pilih jenis peran akun yang ingin Anda daftarkan
		</CardDescription>
	</CardHeader>

	<form onsubmit={handleSubmit}>
		<CardContent class="space-y-4">
			<!-- Role Toggle (FR-01.1 only allows UMKM and Mitra for public registration) -->
			<div class="space-y-1.5">
				<label for="role-umkm" class="text-xs font-semibold text-foreground">
					Jenis Peran Akun
				</label>
				<div class="grid grid-cols-2 gap-2">
					<button
						id="role-umkm"
						type="button"
						class="rounded-xl border p-2.5 text-xs font-semibold transition-all {role === 'umkm'
							? 'border-indigo-600 bg-indigo-50/80 text-indigo-700 shadow-xs'
							: 'border-border bg-card text-muted-foreground hover:bg-muted'}"
						onclick={() => (role = 'umkm')}
					>
						Pelaku UMKM
					</button>
					<button
						type="button"
						class="rounded-xl border p-2.5 text-xs font-semibold transition-all {role === 'mitra'
							? 'border-cyan-600 bg-cyan-50/80 text-cyan-700 shadow-xs'
							: 'border-border bg-card text-muted-foreground hover:bg-muted'}"
						onclick={() => (role = 'mitra')}
					>
						Mitra Industri
					</button>
				</div>
				<p class="text-[11px] text-muted-foreground">
					* Akun Pemda & Superadmin diprovisi khusus oleh administrator.
				</p>
			</div>

			<div class="space-y-2">
				<label for="name" class="text-xs font-semibold text-foreground">
					Nama Lengkap / Penanggung Jawab
				</label>
				<Input id="name" type="text" placeholder="Nama Anda" bind:value={name} required />
			</div>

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
				<label for="password" class="text-xs font-semibold text-foreground">Password</label>
				<Input
					id="password"
					type="password"
					placeholder="Minimal 8 karakter"
					bind:value={password}
					required
					autocomplete="new-password"
				/>
			</div>
		</CardContent>

		<CardFooter class="flex flex-col gap-3 pt-2">
			<Button
				type="submit"
				class="w-full bg-indigo-600 text-white hover:bg-indigo-700"
				disabled={loading}
			>
				{loading ? 'Mendaftarkan...' : 'Daftar Akun'}
			</Button>

			<div class="pt-1 text-center text-xs text-muted-foreground">
				Sudah memiliki akun?{' '}
				<a href="/login" class="font-semibold text-indigo-600 hover:underline">Masuk di sini</a>
			</div>
		</CardFooter>
	</form>
</Card>
