<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'username' => ['required', 'string', 'min:3', 'max:50', 'alpha_dash'],
            'name' => ['nullable', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ]);

        if (DB::selectOne('SELECT id FROM users WHERE username = ? LIMIT 1', [$validated['username']])) {
            throw ValidationException::withMessages([
                'username' => ['The username has already been taken.'],
            ]);
        }

        if (DB::selectOne('SELECT id FROM users WHERE email = ? LIMIT 1', [$validated['email']])) {
            throw ValidationException::withMessages([
                'email' => ['The email has already been taken.'],
            ]);
        }

        $now = now()->toDateTimeString();
        $name = $validated['name'] ?? $validated['username'];
        $passwordHash = Hash::make($validated['password']);

        DB::insert(
            'INSERT INTO users (username, name, email, password, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
            [$validated['username'], $name, $validated['email'], $passwordHash, $now, $now]
        );
        $userId = (int) DB::getPdo()->lastInsertId();

        $user = DB::selectOne(
            'SELECT id, username, name, email, email_verified_at, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
            [$userId]
        );
        $user->id = (int) $user->id;

        $plainToken = $this->issueToken($userId);

        return response()->json([
            'user' => $user,
            'token' => $plainToken,
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'login' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        $column = filter_var($validated['login'], FILTER_VALIDATE_EMAIL) ? 'email' : 'username';

        $userRow = DB::selectOne(
            "SELECT id, username, name, email, email_verified_at, password, created_at, updated_at
             FROM users WHERE {$column} = ? LIMIT 1",
            [$validated['login']]
        );

        if (! $userRow || ! Hash::check($validated['password'], $userRow->password)) {
            throw ValidationException::withMessages([
                'login' => ['Invalid credentials.'],
            ]);
        }

        $plainToken = $this->issueToken((int) $userRow->id);

        unset($userRow->password);
        $userRow->id = (int) $userRow->id;

        return response()->json([
            'user' => $userRow,
            'token' => $plainToken,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $tokenId = $request->attributes->get('auth_token_id');
        if ($tokenId) {
            DB::delete('DELETE FROM api_tokens WHERE id = ?', [(int) $tokenId]);
        }

        return response()->json([
            'message' => 'Logged out successfully.',
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->attributes->get('auth_user');
        $user->id = (int) $user->id;

        return response()->json($user);
    }

    private function issueToken(int $userId): string
    {
        $plainToken = Str::random(64);
        $tokenHash = hash('sha256', $plainToken);
        $now = now()->toDateTimeString();

        DB::insert(
            'INSERT INTO api_tokens (user_id, name, token_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
            [$userId, 'api-token', $tokenHash, $now, $now]
        );

        return $plainToken;
    }
}
