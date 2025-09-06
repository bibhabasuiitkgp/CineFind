from fastapi import APIRouter, HTTPException, status, Depends
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from passlib.context import CryptContext
from jose import JWTError, jwt
from datetime import datetime, timedelta
from pymongo import MongoClient
from bson import ObjectId
import os
from typing import Optional
from dotenv import load_dotenv

load_dotenv()

from schemas.login import UserRegistration, UserLogin, UserResponse, Token, TokenData

# Configuration
SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# MongoDB connection
MONGO_URL = os.getenv("MONGO_URL")
client = MongoClient(MONGO_URL)
db = client.CineFind
users_collection = db.users

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

router = APIRouter(prefix="/auth", tags=["Authentication"])


def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password):
    return pwd_context.hash(password)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def get_user_by_email(email: str):
    return users_collection.find_one({"email": email})


def create_user(user_data: dict):
    user_data["created_at"] = datetime.utcnow()
    user_data["is_active"] = True
    result = users_collection.insert_one(user_data)
    return users_collection.find_one({"_id": result.inserted_id})


async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
        token_data = TokenData(email=email)
    except JWTError:
        raise credentials_exception

    user = get_user_by_email(email=token_data.email)
    if user is None:
        raise credentials_exception
    return user


@router.post("/register", response_model=Token)
async def register_user(user_data: UserRegistration):
    # Check if user already exists
    existing_user = get_user_by_email(user_data.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered"
        )

    # Hash password
    hashed_password = get_password_hash(user_data.password)

    # Create user document
    user_doc = {
        "full_name": user_data.full_name,
        "email": user_data.email,
        "password": hashed_password,
        "phone_number": user_data.phone_number,
        "date_of_birth": user_data.date_of_birth,
        "country": user_data.country,
    }

    # Save user to database
    created_user = create_user(user_doc)

    # Create access token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": created_user["email"]}, expires_delta=access_token_expires
    )

    # Prepare user response
    user_response = UserResponse(
        id=str(created_user["_id"]),
        full_name=created_user["full_name"],
        email=created_user["email"],
        phone_number=created_user.get("phone_number"),
        date_of_birth=created_user.get("date_of_birth"),
        country=created_user.get("country"),
        created_at=created_user["created_at"],
        is_active=created_user["is_active"],
    )

    return Token(access_token=access_token, token_type="bearer", user=user_response)


@router.post("/login", response_model=Token)
async def login_user(user_credentials: UserLogin):
    # Find user by email
    user = get_user_by_email(user_credentials.email)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Verify password
    if not verify_password(user_credentials.password, user["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Create access token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["email"]}, expires_delta=access_token_expires
    )

    # Prepare user response
    user_response = UserResponse(
        id=str(user["_id"]),
        full_name=user["full_name"],
        email=user["email"],
        phone_number=user.get("phone_number"),
        date_of_birth=user.get("date_of_birth"),
        country=user.get("country"),
        created_at=user["created_at"],
        is_active=user["is_active"],
    )

    return Token(access_token=access_token, token_type="bearer", user=user_response)


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=str(current_user["_id"]),
        full_name=current_user["full_name"],
        email=current_user["email"],
        phone_number=current_user.get("phone_number"),
        date_of_birth=current_user.get("date_of_birth"),
        country=current_user.get("country"),
        created_at=current_user["created_at"],
        is_active=current_user["is_active"],
    )


@router.post("/logout")
async def logout_user():
    return {"message": "Successfully logged out"}
