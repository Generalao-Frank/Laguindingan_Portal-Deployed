<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Faculties;
use App\Models\Students;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $this->checkTooManyFailedAttempts();
        $loginData = array(
            'email' => $request->email,
            'password' => $request->password
        );

        if (!auth()->attempt($loginData)) {
            RateLimiter::hit($this->throttleKey(), $seconds = 3600);
            return response(['message' => 'Invalid Credentials'], 403);
        }

        RateLimiter::clear($this->throttleKey());
        $user = auth()->user();
        $accessToken = $user->createToken('authToken')->plainTextToken;

        $responseData = [
            'user' => $user,
            'access_token' => $accessToken,
            'role' => $user->role
        ];

        // Add role-specific data
        if ($user->role === 'faculty') {
            $faculty = Faculties::where('user_id', $user->id)->firstOrFail();
            $responseData['faculty_id'] = $faculty->id;
        } elseif ($user->role === 'student') {
            $student = Students::where('user_id', $user->id)->firstOrFail();
            $responseData['student_id'] = $student->id;
            $responseData['lrn'] = $student->lrn;
            $responseData['attendance_profile'] = $student->attendance_profile;
        }

        return response($responseData, 200);
    }

    /**
     * Get the rate limiting throttle key for the request.
     *
     * @return string
     */
    public function throttleKey()
    {
        return Str::lower(request('email')) . '|' . request()->ip();
    }

    /**
     * Ensure the login request is not rate limited.
     *
     * @return void
     */
    public function checkTooManyFailedAttempts()
    {
        if (!RateLimiter::tooManyAttempts($this->throttleKey(), 3)) {
            return;
        }

        $seconds = RateLimiter::availableIn($this->throttleKey());

        abort(response()->json([
            'message' => 'Too many login attempts. Try again in ' . ceil($seconds / 60) . ' minutes.'
        ], 429));
    }

    public function logout(Request $request)
    {
        // Delete only the token that made this request, so signing out in one
        // browser leaves other sessions for the same account alone.
        $request->user()->currentAccessToken()?->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Successfully logged out'
        ]);
    }

    public function apiLoginError(Request $request)
    {
        return response()->json([
            'error' => true,
            'message' => 'Unauthenticated.'
        ], 401);
    }
}
