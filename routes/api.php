<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\API\StudentsController;
use App\Http\Controllers\API\EmployeesController;
use App\Http\Controllers\API\GlobalController;
use App\Http\Controllers\API\SchoolStructureController;
use App\Http\Controllers\API\ClassroomRosterController;
use App\Http\Controllers\API\FacultyController;
use App\Http\Controllers\ClassroomController;
use App\Http\Controllers\QuizController;
use App\Http\Controllers\StudentPracticeController;
use App\Http\Controllers\API\ClassworkClassCommentController;
use App\Http\Controllers\StudentPortalController;
use App\Http\Controllers\AttendanceExcuseController;
use App\Http\Controllers\AcademicApprovalController;
use App\Http\Controllers\GradebookExportController;
use App\Http\Controllers\API\StudyMaterialController;


/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| is assigned the "api" middleware group. Enjoy building your API!
|
*/

Route::middleware('auth:sanctum')->get('/user', function (Request $request) {
    return $request->user();
});

Route::group([
    'namespace' => 'API'
], function () {
    Route::group([
        'middleware' => 'auth:sanctum'
    ], function () {

        Route::group(['prefix' => 'students'], function () {
            Route::post('student-list', [StudentsController::class, 'index']);
            Route::post('promote', [StudentsController::class, 'promote'])
                ->middleware('role:admin');
            Route::post('/', [StudentsController::class, 'store']);
            Route::post('/import', [StudentsController::class, 'import']);
            Route::post('/save-import', [StudentsController::class, 'saveImport']);
        });

        Route::group(['prefix' => 'faculties'], function () {
            Route::get('/', [FacultyController::class, 'index']);
            Route::post('/dashboard', [FacultyController::class, 'dashboard']);
            Route::post('/', [FacultyController::class, 'store']);
            Route::get('get-classroom', [ClassroomController::class, 'index']);
            Route::get('dashboard-overview', [ClassroomController::class, 'dashboardOverview']);
            Route::post('store-classroom', [ClassroomController::class, 'store']);
            Route::post('store-classroom-students', [ClassroomController::class, 'storeClassroomStudents']);
            Route::get('get-classroom-students/{id}', [ClassroomController::class, 'classroomStudents']);
            Route::get('student-profile/{studentId}/{classSlug?}', [ClassroomController::class, 'studentProfile']);
            Route::get('classroom-activities/{slug}', [ClassroomController::class, 'classroomActivities']);
            Route::get('get-classroom-attendance/{id}', [ClassroomController::class, 'classroomAttendance']);
            Route::get('get-classroom-attendance/{id}/{date}', [ClassroomController::class, 'classroomAttendanceDetails']);
            Route::delete('delete-classroom-students', [ClassroomController::class, 'deleteClassroomStudents']);
            Route::get('get-classroom-archive', [ClassroomController::class, 'getClassroomArchive']);
            Route::post('store-classwork', [ClassroomController::class, 'storeClasswork']);
            Route::get('classroom-topics/{id}', [ClassroomController::class, 'classroomTopics']);
            Route::post('store-classwork-topic', [ClassroomController::class, 'storeClassworkTopic']);
            Route::post('update-classwork-topic/{id}', [ClassroomController::class, 'updateClassworkTopic']);
            Route::post('delete-classwork-topic/{id}', [ClassroomController::class, 'deleteClassworkTopic']);
            Route::post('reorder-classwork-topics', [ClassroomController::class, 'reorderClassworkTopics']);
            Route::get('classworks/{id}', [ClassroomController::class, 'classWorks']);
            Route::get('get-classwork-submission/{id}', [ClassroomController::class, 'classWorksSubmission']);
            Route::post('store-classwork-topic-score', [ClassroomController::class, 'storeClassworkTopicScore']);
            Route::post('store-classwork-topic-score-bulk', [ClassroomController::class, 'storeClassworkTopicScoreBulk']);
            Route::post('return-classwork-submission', [ClassroomController::class, 'returnClassworkSubmission']);
            Route::post('update-student-row-color', [ClassroomController::class, 'updateStudentRowColor']);
            Route::post('update-quiz-question-score', [QuizController::class, 'updateQuizQuestionScore']);
            Route::get('get-classwork-gradesheet/{id}', [ClassroomController::class, 'classWorkGradesheet']);
            Route::get('classroom-settings/{id}', [ClassroomController::class, 'classroomSettings']);
            Route::post('grade-sheet/share/{classId}', [\App\Http\Controllers\GradeSheetShareController::class, 'generate']);
            Route::post('store-academic-records', [ClassroomController::class, 'storeAcademicRecords']);
            Route::post('delete-classwork', [ClassroomController::class, 'deleteClasswork']);
            

            // Reads a hand-written score off a photo of a checked paper.
            // Teachers and admin only — learners must never score themselves.
            Route::post('ocr-score', [\App\Http\Controllers\ScoreOcrController::class, 'read'])
                ->middleware('role:faculty,admin');

            Route::post('ocr-identity', [\App\Http\Controllers\ScoreOcrController::class, 'readIdentity'])
    ->middleware('role:faculty,admin');

            // Paper answer sheets: DomPDF bubble sheet out, photo of the
            // answered sheet back in for auto-checking. Faculty/admin only.
            Route::get('answer-sheet/{classworkId}', [\App\Http\Controllers\AnswerSheetController::class, 'print']);
                
            Route::post('answer-sheet-check', [\App\Http\Controllers\AnswerSheetController::class, 'check'])
                ->middleware('role:faculty,admin');

            // Gradebook export + excuse review (faculty)
            Route::get('gradebook-export/{classSlug}', [GradebookExportController::class, 'export']);
            Route::get('attendance-excuses/{classSlug}', [AttendanceExcuseController::class, 'index']);
            Route::post('attendance-excuses/{id}/review', [AttendanceExcuseController::class, 'review']);

        });

        Route::group(['prefix' => 'employees'], function () {
            Route::get('/', [EmployeesController::class, 'index']);
            Route::post('/', [EmployeesController::class, 'store']);
        });

        Route::get('/schoolyear', [GlobalController::class, 'getSchoolyears']);
        Route::post('/schoolyear', [SchoolStructureController::class, 'storeSchoolYear']);
        Route::get('/schoolyear/{id}', [GlobalController::class, 'getSYDetails']);
        Route::post('/schoolyear/{id}/classroom', [GlobalController::class, 'storeSYClassroom']);
        Route::get('/quarters', [GlobalController::class, 'getQuarters']);

        // Class rosters — admin creates the class first, then assigns learners.
        Route::middleware('role:admin')->prefix('admin/classroom/{classId}')->group(function () {
            Route::get('roster', [ClassroomRosterController::class, 'index']);
            Route::post('roster', [ClassroomRosterController::class, 'store']);
            Route::post('roster/enroll-section', [ClassroomRosterController::class, 'enrollSection']);
        });

        // School structure — grade levels (Kinder–Grade 6) and their sections.
        Route::get('/grade-levels', [SchoolStructureController::class, 'gradeLevels']);
        Route::get('/sections', [SchoolStructureController::class, 'sections']);
        Route::post('/sections', [SchoolStructureController::class, 'storeSection']);
        Route::get('/faculty-list', [GlobalController::class, 'facultyList']);
        Route::get('/student-email-list/{id}', [GlobalController::class, 'studentEmailList']);
        Route::get('/dashboad-data', [GlobalController::class, 'dashboadData']);
        Route::get('/admin/dashboard-overview', [GlobalController::class, 'adminDashboardOverview']);
        Route::get('/admin/student-summary/{id}', [GlobalController::class, 'adminStudentSummary']);

        //  Auto-generate roll numbers for a section (permanent, Male→Female, A-Z)
        Route::post('sections/{sectionId}/generate-roll-numbers',
    [\App\Http\Controllers\SectionRollNumberController::class, 'generate'])
    ->middleware('role:admin,faculty');

        
        // Grade approval: faculty submit -> admin decides -> students see it
        Route::get('/admin/academic-records', [AcademicApprovalController::class, 'index']);
        Route::get('/admin/academic-records/{id}', [AcademicApprovalController::class, 'show']);
        Route::post('/admin/academic-records/{id}/approve', [AcademicApprovalController::class, 'approve']);
        Route::post('/admin/academic-records/{id}/decline', [AcademicApprovalController::class, 'decline']);

        // Student portal (mobile): academic record, due-work digest, excuses
        Route::group(['prefix' => 'student'], function () {
            Route::get('academic-record', [StudentPortalController::class, 'academicRecord']);
            Route::get('due-work', [StudentPortalController::class, 'dueWork']);
            Route::get('home-insights', [StudentPortalController::class, 'homeInsights']);
            Route::get('attendance-excuses', [StudentPortalController::class, 'myExcuses']);
            Route::post('attendance-excuses', [StudentPortalController::class, 'storeExcuse']);
        });
      
        Route::get('/profile', [GlobalController::class, 'profile']);
        Route::get('/my-profile', [ClassroomController::class, 'myProfile']);
        Route::post('/my-activities/mark-all-read', [ClassroomController::class, 'markAllNotificationsRead']);
        Route::post('/my-activities/mark-all-unread', [ClassroomController::class, 'markAllNotificationsUnread']);
Route::post('/my-activities/{id}/read', [ClassroomController::class, 'markNotificationRead']);
        Route::get('/my-activities', [ClassroomController::class, 'myActivities']);
        Route::get('/my-activities/{id}', [ClassroomController::class, 'myActivity']);
        Route::get('/my-schoolmates', [ClassroomController::class, 'mySchoolmates']);
        Route::get('/my-instructors', [ClassroomController::class, 'myInstructors']);

        Route::post('/student-search', [GlobalController::class, 'studentSearch']);
        Route::post('/edit-personal-details', [GlobalController::class, 'editPersonalDetails']);
        Route::post('/edit-skills', [GlobalController::class, 'editSkills']);
        Route::post('/update-profile', [GlobalController::class, 'updateProfile']);
        Route::post('/update-my-profile', [GlobalController::class, 'updateMyProfile']);
        Route::post('/portal-settings', [GlobalController::class, 'savePortalSettings']);
        Route::post('/edit-about', [GlobalController::class, 'editAbout']);
        Route::post('/edit-password', [GlobalController::class, 'editPassword']);
        Route::get('/settings', [GlobalController::class, 'settings']);
        Route::patch('/update-settings', [GlobalController::class, 'updateSettings']);

        Route::get('/subjects', [ClassroomController::class, 'subjects']);
        Route::get('/faculty-subjects', [ClassroomController::class, 'facultySubjects']);
        Route::get('/faculty-subjects-overview', [ClassroomController::class, 'facultySubjectsOverview']);
        Route::post('/store-student-work-link', [ClassroomController::class, 'storeStudentWorkLink']);
        Route::post('/student-turn-in', [ClassroomController::class, 'studentTurnIn']);
        Route::get('classworks-submission/{id}', [ClassroomController::class, 'classworkSubmission']);
        Route::post('store-student-submission', [ClassroomController::class, 'storeStudentSubmission']);
        Route::post('delete-student-work', [ClassroomController::class, 'deleteStudentSubmission']);
        Route::post('update-classroom-settings', [ClassroomController::class, 'updateClassroomSettings']);

          Route::prefix('study-materials/{classSlug}')->group(function () {
            Route::get('/', [StudyMaterialController::class, 'index']);
            Route::post('/', [StudyMaterialController::class, 'store']);
            Route::delete('/{id}', [StudyMaterialController::class, 'destroy']);
        });

        // Global Private Messaging (Facebook-style)
        // Chat endpoints have their own wide rate-limit bucket — they
        // legitimately burst (send + mark-read + typing + list refresh)
        // and the default 60/min api limiter trips a 429 inside a single
        // user typing session.
        Route::middleware('throttle:chat')->group(function () {

            // Classroom group chat — one default group per classroom.
        });

        Route::post('store-subject', [GlobalController::class, 'storeSubject']);
        Route::get('/subjects', [ClassroomController::class, 'subjects']);
        Route::get('/get-subjects', [GlobalController::class, 'getSubjects']);

        Route::prefix('classwork/{classworkId}')->group(function () {
            Route::get('class-messages', [ClassworkClassCommentController::class, 'index']);
            Route::post('class-messages', [ClassworkClassCommentController::class, 'store']);
            Route::put('class-messages/{id}', [ClassworkClassCommentController::class, 'update']);
            Route::delete('class-messages/{id}', [ClassworkClassCommentController::class, 'destroy']);
        });
    });

    /*
    | The routes below were previously registered outside the auth:sanctum group,
    | leaving them reachable without a token. Every handler here resolves the
    | caller via auth('api') (or acts on their behalf), so they require a token.
    */
    Route::middleware('auth:sanctum')->group(function () {

    Route::post('store-question', [ClassroomController::class, 'storeQuestion']);
    Route::post('classroom/question-list', [ClassroomController::class, 'questionList']);
    Route::post('manual-attendance', [ClassroomController::class, 'manualAttendance']);
    Route::post('/quizzes', [QuizController::class, 'store']);
    Route::get('/quizzes', [QuizController::class, 'show']);

    // Quiz Library "Print" — a DomPDF download of the quiz paper.
    Route::get('/quiz-paper/{quizId}', [\App\Http\Controllers\QuizPaperController::class, 'download'])
        ->middleware('role:faculty,admin');
    Route::get('/quizzes/years', [QuizController::class, 'getCreatedYears']);
    Route::get('/update-quizze-status', [QuizController::class, 'updateStatus']);
    Route::post('/start-quiz-work', [QuizController::class, 'startQuizWork']);

    Route::get('/get-quiz-status/{id}', [QuizController::class, 'getQuizStatuses']);
    Route::get('/get-quiz-request', [QuizController::class, 'getQuizRequest']);
    Route::post('/approve-request', [QuizController::class, 'approveRequest']);
    Route::post('/send-quiz-request', [QuizController::class, 'sendQuizRequest']);
    Route::post('/cancel-quiz-request', [QuizController::class, 'cancelQuizRequest']);
    Route::post('/check-request-approval', [QuizController::class, 'checkQuizApproval']);
    Route::get('/questions-statistics/{id}', [QuizController::class, 'questionsStatistics']);

    Route::post('/save-student-quiz', [QuizController::class, 'saveStudentQuiz']);
    Route::get('/quiz-result/{classQuizId}', [QuizController::class, 'getQuizResult']);

    /* Student study tools — own quiz history only, nothing graded. */
    Route::get('/student/weak-topics', [StudentPracticeController::class, 'weakTopics']);
    Route::post('/student/practice-questions', [StudentPracticeController::class, 'practiceQuestions']);

    }); // end auth:sanctum
});

Route::post('/login', 'App\Http\Controllers\AuthController@login');

Route::middleware('auth:sanctum')->post('/logout', [App\Http\Controllers\AuthController::class, 'logout']);

Route::get('/login-api', 'App\Http\Controllers\AuthController@apiLoginError')->name('login-api');

// Public grade sheet share — no auth required
Route::get('/grade-sheet/public/{token}', [\App\Http\Controllers\GradeSheetShareController::class, 'view']);

