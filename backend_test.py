import requests
import sys
import json
from datetime import datetime

class SchoolManagementAPITester:
    def __init__(self, base_url="https://campusadmin-8.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        self.created_ids = {
            'students': [],
            'teachers': [],
            'classes': [],
            'attendance': [],
            'grades': []
        }

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
        
        result = {
            "test": name,
            "status": "PASS" if success else "FAIL",
            "details": details
        }
        self.test_results.append(result)
        
        status_icon = "✅" if success else "❌"
        print(f"{status_icon} {name}: {details}")

    def run_test(self, name, method, endpoint, expected_status, data=None, description=""):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)

            success = response.status_code == expected_status
            
            if success:
                try:
                    response_data = response.json()
                    details = f"Status: {response.status_code}"
                    if description:
                        details += f" - {description}"
                    self.log_test(name, True, details)
                    return True, response_data
                except:
                    details = f"Status: {response.status_code} (No JSON response)"
                    self.log_test(name, True, details)
                    return True, {}
            else:
                try:
                    error_data = response.json()
                    details = f"Expected {expected_status}, got {response.status_code}: {error_data.get('detail', 'Unknown error')}"
                except:
                    details = f"Expected {expected_status}, got {response.status_code}: {response.text[:100]}"
                self.log_test(name, False, details)
                return False, {}

        except Exception as e:
            self.log_test(name, False, f"Request failed: {str(e)}")
            return False, {}

    def test_auth_flow(self):
        """Test authentication endpoints"""
        print("\n🔐 Testing Authentication...")
        
        # Test registration
        test_username = f"admin_{datetime.now().strftime('%H%M%S')}"
        test_password = "TestPass123!"
        
        success, response = self.run_test(
            "Admin Registration",
            "POST",
            "auth/register",
            200,
            data={"username": test_username, "password": test_password},
            description="Register new admin"
        )
        
        if success and 'token' in response:
            self.token = response['token']
            
            # Test login with same credentials
            success, login_response = self.run_test(
                "Admin Login",
                "POST", 
                "auth/login",
                200,
                data={"username": test_username, "password": test_password},
                description="Login with registered credentials"
            )
            
            # Test token verification
            self.run_test(
                "Token Verification",
                "GET",
                "auth/verify",
                200,
                description="Verify JWT token"
            )
            
            return True
        else:
            print("❌ Authentication failed - cannot proceed with other tests")
            return False

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        print("\n📊 Testing Dashboard...")
        
        self.run_test(
            "Dashboard Stats",
            "GET",
            "dashboard/stats",
            200,
            description="Fetch dashboard statistics"
        )

    def test_students_crud(self):
        """Test Students CRUD operations"""
        print("\n👨‍🎓 Testing Students CRUD...")
        
        # Create student
        student_data = {
            "name": "John Doe",
            "grade": "10th",
            "email": "john.doe@test.com",
            "phone": "1234567890",
            "enrollment_date": "2024-01-15",
            "address": "123 Test Street",
            "parent_contact": "9876543210"
        }
        
        success, response = self.run_test(
            "Create Student",
            "POST",
            "students",
            200,
            data=student_data,
            description="Add new student"
        )
        
        if success and 'id' in response:
            student_id = response['id']
            self.created_ids['students'].append(student_id)
            
            # Get all students
            self.run_test(
                "Get All Students",
                "GET",
                "students",
                200,
                description="Fetch all students"
            )
            
            # Get specific student
            self.run_test(
                "Get Student by ID",
                "GET",
                f"students/{student_id}",
                200,
                description="Fetch student by ID"
            )
            
            # Update student
            updated_data = student_data.copy()
            updated_data["name"] = "John Updated"
            
            self.run_test(
                "Update Student",
                "PUT",
                f"students/{student_id}",
                200,
                data=updated_data,
                description="Update student information"
            )
            
            # Delete student (will be done in cleanup)

    def test_teachers_crud(self):
        """Test Teachers CRUD operations"""
        print("\n👩‍🏫 Testing Teachers CRUD...")
        
        # Create teacher
        teacher_data = {
            "name": "Jane Smith",
            "subjects": ["Math", "Physics"],
            "email": "jane.smith@test.com",
            "phone": "1234567891",
            "join_date": "2024-01-10",
            "qualification": "M.Sc Physics"
        }
        
        success, response = self.run_test(
            "Create Teacher",
            "POST",
            "teachers",
            200,
            data=teacher_data,
            description="Add new teacher"
        )
        
        if success and 'id' in response:
            teacher_id = response['id']
            self.created_ids['teachers'].append(teacher_id)
            
            # Get all teachers
            self.run_test(
                "Get All Teachers",
                "GET",
                "teachers",
                200,
                description="Fetch all teachers"
            )
            
            # Get specific teacher
            self.run_test(
                "Get Teacher by ID",
                "GET",
                f"teachers/{teacher_id}",
                200,
                description="Fetch teacher by ID"
            )
            
            # Update teacher
            updated_data = teacher_data.copy()
            updated_data["name"] = "Jane Updated"
            
            self.run_test(
                "Update Teacher",
                "PUT",
                f"teachers/{teacher_id}",
                200,
                data=updated_data,
                description="Update teacher information"
            )

    def test_classes_crud(self):
        """Test Classes CRUD operations"""
        print("\n🏫 Testing Classes CRUD...")
        
        # Create class
        class_data = {
            "name": "Mathematics A",
            "grade": "10th",
            "section": "A",
            "teacher_id": self.created_ids['teachers'][0] if self.created_ids['teachers'] else None,
            "teacher_name": "Jane Updated" if self.created_ids['teachers'] else None
        }
        
        success, response = self.run_test(
            "Create Class",
            "POST",
            "classes",
            200,
            data=class_data,
            description="Add new class"
        )
        
        if success and 'id' in response:
            class_id = response['id']
            self.created_ids['classes'].append(class_id)
            
            # Get all classes
            self.run_test(
                "Get All Classes",
                "GET",
                "classes",
                200,
                description="Fetch all classes"
            )
            
            # Get specific class
            self.run_test(
                "Get Class by ID",
                "GET",
                f"classes/{class_id}",
                200,
                description="Fetch class by ID"
            )
            
            # Update class
            updated_data = class_data.copy()
            updated_data["name"] = "Mathematics Advanced"
            
            self.run_test(
                "Update Class",
                "PUT",
                f"classes/{class_id}",
                200,
                data=updated_data,
                description="Update class information"
            )

    def test_attendance_crud(self):
        """Test Attendance CRUD operations"""
        print("\n📅 Testing Attendance CRUD...")
        
        if not self.created_ids['students'] or not self.created_ids['classes']:
            print("⚠️ Skipping attendance tests - no students or classes created")
            return
        
        # Create attendance record
        attendance_data = {
            "student_id": self.created_ids['students'][0],
            "student_name": "John Updated",
            "class_id": self.created_ids['classes'][0],
            "class_name": "Mathematics Advanced",
            "date": "2024-01-15",
            "status": "present"
        }
        
        success, response = self.run_test(
            "Create Attendance",
            "POST",
            "attendance",
            200,
            data=attendance_data,
            description="Record attendance"
        )
        
        if success and 'id' in response:
            attendance_id = response['id']
            self.created_ids['attendance'].append(attendance_id)
            
            # Get all attendance
            self.run_test(
                "Get All Attendance",
                "GET",
                "attendance",
                200,
                description="Fetch all attendance records"
            )
            
            # Get specific attendance
            self.run_test(
                "Get Attendance by ID",
                "GET",
                f"attendance/{attendance_id}",
                200,
                description="Fetch attendance by ID"
            )
            
            # Update attendance
            updated_data = attendance_data.copy()
            updated_data["status"] = "late"
            
            self.run_test(
                "Update Attendance",
                "PUT",
                f"attendance/{attendance_id}",
                200,
                data=updated_data,
                description="Update attendance status"
            )

    def test_grades_crud(self):
        """Test Grades CRUD operations"""
        print("\n📝 Testing Grades CRUD...")
        
        if not self.created_ids['students'] or not self.created_ids['classes']:
            print("⚠️ Skipping grades tests - no students or classes created")
            return
        
        # Create grade record
        grade_data = {
            "student_id": self.created_ids['students'][0],
            "student_name": "John Updated",
            "class_id": self.created_ids['classes'][0],
            "subject": "Mathematics",
            "marks": 85.5,
            "max_marks": 100.0,
            "exam_type": "Midterm",
            "date": "2024-01-20"
        }
        
        success, response = self.run_test(
            "Create Grade",
            "POST",
            "grades",
            200,
            data=grade_data,
            description="Record grade"
        )
        
        if success and 'id' in response:
            grade_id = response['id']
            self.created_ids['grades'].append(grade_id)
            
            # Get all grades
            self.run_test(
                "Get All Grades",
                "GET",
                "grades",
                200,
                description="Fetch all grades"
            )
            
            # Get specific grade
            self.run_test(
                "Get Grade by ID",
                "GET",
                f"grades/{grade_id}",
                200,
                description="Fetch grade by ID"
            )
            
            # Update grade
            updated_data = grade_data.copy()
            updated_data["marks"] = 90.0
            
            self.run_test(
                "Update Grade",
                "PUT",
                f"grades/{grade_id}",
                200,
                data=updated_data,
                description="Update grade marks"
            )

    def cleanup_test_data(self):
        """Clean up created test data"""
        print("\n🧹 Cleaning up test data...")
        
        # Delete in reverse order of dependencies
        for grade_id in self.created_ids['grades']:
            self.run_test(
                f"Delete Grade {grade_id[:8]}",
                "DELETE",
                f"grades/{grade_id}",
                200,
                description="Clean up grade record"
            )
        
        for attendance_id in self.created_ids['attendance']:
            self.run_test(
                f"Delete Attendance {attendance_id[:8]}",
                "DELETE",
                f"attendance/{attendance_id}",
                200,
                description="Clean up attendance record"
            )
        
        for class_id in self.created_ids['classes']:
            self.run_test(
                f"Delete Class {class_id[:8]}",
                "DELETE",
                f"classes/{class_id}",
                200,
                description="Clean up class"
            )
        
        for teacher_id in self.created_ids['teachers']:
            self.run_test(
                f"Delete Teacher {teacher_id[:8]}",
                "DELETE",
                f"teachers/{teacher_id}",
                200,
                description="Clean up teacher"
            )
        
        for student_id in self.created_ids['students']:
            self.run_test(
                f"Delete Student {student_id[:8]}",
                "DELETE",
                f"students/{student_id}",
                200,
                description="Clean up student"
            )

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting School Management API Tests")
        print(f"Backend URL: {self.base_url}")
        
        # Test authentication first
        if not self.test_auth_flow():
            return False
        
        # Test all CRUD operations
        self.test_dashboard_stats()
        self.test_students_crud()
        self.test_teachers_crud()
        self.test_classes_crud()
        self.test_attendance_crud()
        self.test_grades_crud()
        
        # Clean up test data
        self.cleanup_test_data()
        
        # Print summary
        print(f"\n📊 Test Summary:")
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Tests Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        return self.tests_passed == self.tests_run

def main():
    tester = SchoolManagementAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())