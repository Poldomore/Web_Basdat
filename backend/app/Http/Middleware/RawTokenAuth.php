<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class RawTokenAuth
{
    public function handle(Request $request, Closure $next): Response
    {
        $plainToken = $request->bearerToken();
        if (! $plainToken) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $tokenHash = hash('sha256', $plainToken);

        $row = DB::selectOne(
            'SELECT u.id, u.username, u.name, u.email, u.email_verified_at, u.created_at, u.updated_at, t.id AS token_id
             FROM api_tokens t
             INNER JOIN users u ON u.id = t.user_id
             WHERE t.token_hash = ?
             LIMIT 1',
            [$tokenHash]
        );

        if (! $row) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $tokenId = (int) $row->token_id;
        unset($row->token_id);

        DB::update(
            'UPDATE api_tokens SET last_used_at = ? WHERE id = ?',
            [now()->toDateTimeString(), $tokenId]
        );

        $request->attributes->set('auth_user', $row);
        $request->attributes->set('auth_token_id', $tokenId);

        return $next($request);
    }
}
