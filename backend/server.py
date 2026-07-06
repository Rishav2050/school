from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

JWT_SECRET = os.environ.get('JWT_SECRET', 'school_management_secret_key_2024')
JWT_ALGORITHM = 'HS256'

# Models
class AdminCreate(BaseModel):
    username: str
    password: str

class AdminLogin(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    token: str
    username: str

class Student(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    grade: str
    email: EmailStr
    phone: str
    enrollment_date: str
    address: str
    parent_contact: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class StudentCreate(BaseModel):
    name: str
    grade: str
    email: EmailStr
    phone: str
    enrollment_date: str
    address: str
    parent_contact: str

class Teacher(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    subjects: List[str]
    email: EmailStr
    phone: str
    join_date: str
    qualification: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class TeacherCreate(BaseModel):
    name: str
    subjects: List[str]
    email: EmailStr
    phone: str
    join_date: str
    qualification: str

class Class(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    grade: str
    section: str
    teacher_id: Optional[str] = None
    teacher_name: Optional[str] = None
    students_count: int = 0
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class ClassCreate(BaseModel):
    name: str
    grade: str
    section: str
    teacher_id: Optional[str] = None
    teacher_name: Optional[str] = None

class Attendance(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    student_name: str
    class_id: str
    class_name: str
    date: str
    status: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class AttendanceCreate(BaseModel):
    student_id: str
    student_name: str
    class_id: str
    class_name: str
    date: str
    status: str

class Grade(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    student_name: str
    class_id: str
    subject: str
    marks: float
    max_marks: float
    exam_type: str
    date: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class GradeCreate(BaseModel):
    student_id: str
    student_name: str
    class_id: str
    subject: str
    marks: float
    max_marks: float
    exam_type: str
    date: str

class DashboardStats(BaseModel):
    total_students: int
    total_teachers: int
    total_classes: int
    attendance_rate: float

# Helper functions
def create_jwt_token(username: str) -> str:
    payload = {
        'sub': username,
        'exp': datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload['sub']
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

# Auth routes
@api_router.post("/auth/register", response_model=TokenResponse)
async def register_admin(admin: AdminCreate):
    existing = await db.admins.find_one({"username": admin.username}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    hashed = bcrypt.hashpw(admin.password.encode(), bcrypt.gensalt())
    doc = {
        "id": str(uuid.uuid4()),
        "username": admin.username,
        "password_hash": hashed.decode(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.admins.insert_one(doc)
    
    token = create_jwt_token(admin.username)
    return TokenResponse(token=token, username=admin.username)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login_admin(admin: AdminLogin):
    user = await db.admins.find_one({"username": admin.username}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not bcrypt.checkpw(admin.password.encode(), user['password_hash'].encode()):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_jwt_token(admin.username)
    return TokenResponse(token=token, username=admin.username)

@api_router.get("/auth/verify")
async def verify_auth(username: str = Depends(verify_token)):
    return {"username": username}

# Dashboard routes
@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(username: str = Depends(verify_token)):
    total_students = await db.students.count_documents({})
    total_teachers = await db.teachers.count_documents({})
    total_classes = await db.classes.count_documents({})
    
    total_attendance = await db.attendance.count_documents({})
    present_count = await db.attendance.count_documents({"status": "present"})
    attendance_rate = (present_count / total_attendance * 100) if total_attendance > 0 else 0
    
    return DashboardStats(
        total_students=total_students,
        total_teachers=total_teachers,
        total_classes=total_classes,
        attendance_rate=round(attendance_rate, 2)
    )

# Student routes
@api_router.get("/students", response_model=List[Student])
async def get_students(username: str = Depends(verify_token)):
    students = await db.students.find({}, {"_id": 0}).to_list(1000)
    return students

@api_router.post("/students", response_model=Student)
async def create_student(student: StudentCreate, username: str = Depends(verify_token)):
    student_obj = Student(**student.model_dump())
    doc = student_obj.model_dump()
    await db.students.insert_one(doc)
    return student_obj

@api_router.get("/students/{student_id}", response_model=Student)
async def get_student(student_id: str, username: str = Depends(verify_token)):
    student = await db.students.find_one({"id": student_id}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@api_router.put("/students/{student_id}", response_model=Student)
async def update_student(student_id: str, student: StudentCreate, username: str = Depends(verify_token)):
    existing = await db.students.find_one({"id": student_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Student not found")
    
    update_data = student.model_dump()
    await db.students.update_one({"id": student_id}, {"$set": update_data})
    
    updated = await db.students.find_one({"id": student_id}, {"_id": 0})
    return updated

@api_router.delete("/students/{student_id}")
async def delete_student(student_id: str, username: str = Depends(verify_token)):
    result = await db.students.delete_one({"id": student_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"message": "Student deleted successfully"}

# Teacher routes
@api_router.get("/teachers", response_model=List[Teacher])
async def get_teachers(username: str = Depends(verify_token)):
    teachers = await db.teachers.find({}, {"_id": 0}).to_list(1000)
    return teachers

@api_router.post("/teachers", response_model=Teacher)
async def create_teacher(teacher: TeacherCreate, username: str = Depends(verify_token)):
    teacher_obj = Teacher(**teacher.model_dump())
    doc = teacher_obj.model_dump()
    await db.teachers.insert_one(doc)
    return teacher_obj

@api_router.get("/teachers/{teacher_id}", response_model=Teacher)
async def get_teacher(teacher_id: str, username: str = Depends(verify_token)):
    teacher = await db.teachers.find_one({"id": teacher_id}, {"_id": 0})
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return teacher

@api_router.put("/teachers/{teacher_id}", response_model=Teacher)
async def update_teacher(teacher_id: str, teacher: TeacherCreate, username: str = Depends(verify_token)):
    existing = await db.teachers.find_one({"id": teacher_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Teacher not found")
    
    update_data = teacher.model_dump()
    await db.teachers.update_one({"id": teacher_id}, {"$set": update_data})
    
    updated = await db.teachers.find_one({"id": teacher_id}, {"_id": 0})
    return updated

@api_router.delete("/teachers/{teacher_id}")
async def delete_teacher(teacher_id: str, username: str = Depends(verify_token)):
    result = await db.teachers.delete_one({"id": teacher_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Teacher not found")
    return {"message": "Teacher deleted successfully"}

# Class routes
@api_router.get("/classes", response_model=List[Class])
async def get_classes(username: str = Depends(verify_token)):
    classes = await db.classes.find({}, {"_id": 0}).to_list(1000)
    return classes

@api_router.post("/classes", response_model=Class)
async def create_class(class_data: ClassCreate, username: str = Depends(verify_token)):
    class_obj = Class(**class_data.model_dump())
    doc = class_obj.model_dump()
    await db.classes.insert_one(doc)
    return class_obj

@api_router.get("/classes/{class_id}", response_model=Class)
async def get_class(class_id: str, username: str = Depends(verify_token)):
    class_data = await db.classes.find_one({"id": class_id}, {"_id": 0})
    if not class_data:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_data

@api_router.put("/classes/{class_id}", response_model=Class)
async def update_class(class_id: str, class_data: ClassCreate, username: str = Depends(verify_token)):
    existing = await db.classes.find_one({"id": class_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Class not found")
    
    update_data = class_data.model_dump()
    await db.classes.update_one({"id": class_id}, {"$set": update_data})
    
    updated = await db.classes.find_one({"id": class_id}, {"_id": 0})
    return updated

@api_router.delete("/classes/{class_id}")
async def delete_class(class_id: str, username: str = Depends(verify_token)):
    result = await db.classes.delete_one({"id": class_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Class not found")
    return {"message": "Class deleted successfully"}

# Attendance routes
@api_router.get("/attendance", response_model=List[Attendance])
async def get_attendance(username: str = Depends(verify_token)):
    attendance = await db.attendance.find({}, {"_id": 0}).to_list(1000)
    return attendance

@api_router.post("/attendance", response_model=Attendance)
async def create_attendance(attendance: AttendanceCreate, username: str = Depends(verify_token)):
    attendance_obj = Attendance(**attendance.model_dump())
    doc = attendance_obj.model_dump()
    await db.attendance.insert_one(doc)
    return attendance_obj

@api_router.get("/attendance/{attendance_id}", response_model=Attendance)
async def get_attendance_record(attendance_id: str, username: str = Depends(verify_token)):
    attendance = await db.attendance.find_one({"id": attendance_id}, {"_id": 0})
    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return attendance

@api_router.put("/attendance/{attendance_id}", response_model=Attendance)
async def update_attendance(attendance_id: str, attendance: AttendanceCreate, username: str = Depends(verify_token)):
    existing = await db.attendance.find_one({"id": attendance_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    
    update_data = attendance.model_dump()
    await db.attendance.update_one({"id": attendance_id}, {"$set": update_data})
    
    updated = await db.attendance.find_one({"id": attendance_id}, {"_id": 0})
    return updated

@api_router.delete("/attendance/{attendance_id}")
async def delete_attendance(attendance_id: str, username: str = Depends(verify_token)):
    result = await db.attendance.delete_one({"id": attendance_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return {"message": "Attendance record deleted successfully"}

# Grade routes
@api_router.get("/grades", response_model=List[Grade])
async def get_grades(username: str = Depends(verify_token)):
    grades = await db.grades.find({}, {"_id": 0}).to_list(1000)
    return grades

@api_router.post("/grades", response_model=Grade)
async def create_grade(grade: GradeCreate, username: str = Depends(verify_token)):
    grade_obj = Grade(**grade.model_dump())
    doc = grade_obj.model_dump()
    await db.grades.insert_one(doc)
    return grade_obj

@api_router.get("/grades/{grade_id}", response_model=Grade)
async def get_grade(grade_id: str, username: str = Depends(verify_token)):
    grade = await db.grades.find_one({"id": grade_id}, {"_id": 0})
    if not grade:
        raise HTTPException(status_code=404, detail="Grade record not found")
    return grade

@api_router.put("/grades/{grade_id}", response_model=Grade)
async def update_grade(grade_id: str, grade: GradeCreate, username: str = Depends(verify_token)):
    existing = await db.grades.find_one({"id": grade_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Grade record not found")
    
    update_data = grade.model_dump()
    await db.grades.update_one({"id": grade_id}, {"$set": update_data})
    
    updated = await db.grades.find_one({"id": grade_id}, {"_id": 0})
    return updated

@api_router.delete("/grades/{grade_id}")
async def delete_grade(grade_id: str, username: str = Depends(verify_token)):
    result = await db.grades.delete_one({"id": grade_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Grade record not found")
    return {"message": "Grade record deleted successfully"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()