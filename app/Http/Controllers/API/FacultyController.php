<?php

namespace App\Http\Controllers\Api;

use Illuminate\Support\Facades\Auth;
use Dotenv\Validator as DotenvValidator;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Faculties;
use App\Models\Users;
use App\Models\Students;
use App\Models\GroupDetails;
use App\Models\Groups;
use Illuminate\Support\Facades\File;
use DB;
use URL;

class FacultyController extends Controller
{

    public function index(Request $request)
    {
        $perPage = $request->input('per_page', 10);
        $page = max(intval($request->input('page', 0)), 0) + 1;
        $offset = ($page - 1) * $perPage;

        $baseQuery = DB::table('faculty')
            ->join('users', 'faculty.user_id', '=', 'users.id')
            ->where('users.id', '!=', 0)
            ->select('faculty.*', 'users.email', 'users.image');

        // Apply dynamic filters
        $filters = $request->input('filter', []);

        if (!empty($filters['keywords'])) {
            $keyword = $filters['keywords'];
            $baseQuery->where(function ($q) use ($keyword) {
                $q->whereRaw("CONCAT_WS('', fname, lname, mname, users.email) LIKE ?", ["%{$keyword}%"]);
            });
        }

        // Clone query for total count
        $totalRecords = (clone $baseQuery)->count();

        // Get paginated results
        $faculties = $baseQuery
            ->offset($offset)
            ->limit($perPage)
            ->get();

        return response()->json([
            'total' => $totalRecords,
            'per_page' => $perPage,
            'page' => $page,
            'faculties' => $faculties,
        ]);
    }

    public function dashboard() {}

    public function store(Request $request)
    {
        DB::beginTransaction();

        try {
            // Check if email is already used by another user
            $check = Users::whereEmail($request->email)->first();
            if ($check && $check->id != $request->user_id) {
                return response()->json(['result' => false, 'message' => "Email already used by another user!"], 500);
            }

            $fname = strtoupper($request->fname);
            $lname = strtoupper($request->lname);
            $mname = isset($request->mname) && $request->mname != 'undefined' ? strtoupper($request->mname) : '';
            $phone = isset($request->phone) && $request->phone != 'undefined' ? strtoupper($request->phone) : '';

            /**
             * ===========================
             * UPDATE EXISTING FACULTY
             * ===========================
             */
            if (isset($request->id)) {
                $faculty = Faculties::find($request->id);
                if (!$faculty) {
                    return response()->json(['result' => false, 'message' => "Faculty not found!"], 404);
                }

                $user = Users::find($faculty->user_id);
                if (!$user) {
                    return response()->json(['result' => false, 'message' => "User not found!"], 404);
                }

                // Update faculty info
                $faculty->update([
                    'fname' => $fname,
                    'mname' => $mname,
                    'lname' => $lname,
                    'phone' => $phone,
                ]);

                // Prepare data for user update
                $userData = [
                    'email' => $request->email,
                    'name'  => $fname . ' ' . $lname,
                ];

                // ✅ Update password only if provided
                if (!empty($request->password)) {
                    $userData['password'] = bcrypt($request->password);
                }

                // Update user record
                $user->update($userData);

                // Handle image upload
                if ($request->hasFile('image')) {
                    $image = $request->file('image');
                    $uploadPath = public_path('uploads/profile');

                    if (!File::isDirectory($uploadPath)) {
                        File::makeDirectory($uploadPath, 0755, true);
                    }

                    // Delete old image if it exists
                    if ($user->image && File::exists($uploadPath . '/' . $user->image)) {
                        File::delete($uploadPath . '/' . $user->image);
                    }

                    // Save new image
                    $fileName = 'faculty-' . time() . '-' . bin2hex(random_bytes(4)) . '.' . $image->getClientOriginalExtension();
                    $image->move($uploadPath, $fileName);

                    $user->update(['image' => $fileName]);
                }

                DB::commit();
                return response()->json(['result' => true, 'message' => 'Updated successfully']);
            }

            /**
             * ===========================
             * CREATE NEW FACULTY
             * ===========================
             */
            $fileName = '';
            if ($request->hasFile('image')) {
                $image = $request->file('image');
                $fileName = 'faculty-' . rand() . time() . '.' . $image->getClientOriginalExtension();
                $image->move(public_path('uploads/profile'), $fileName);
            }

            $user = Users::create([
                "name" => $fname . ' ' . $lname,
                "email" => $request->email,
                "image" => $fileName,
                "role" => 'faculty',
                "password" => bcrypt($request->password), // default password
            ]);

            Faculties::create([
                "user_id" => $user->id,
                "fname" => $fname,
                "lname" => $lname,
                "mname" => $mname,
                "phone" => $phone,
            ]);

            DB::commit();
            return response()->json(['result' => true, 'message' => 'Created successfully']);
        } catch (\Exception $e) {
            DB::rollBack();
            \Log::error('Faculty store failed: ' . $e->getMessage());
            return response()->json(['result' => false, 'message' => $e->getMessage()], 500);
        }
    }


}
