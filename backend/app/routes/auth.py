from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException
from pymongo.errors import DuplicateKeyError
from ..database import db
from ..schemas import RegisterInput, LoginInput
from ..security import hash_password, verify_password, create_token, current_user
from fastapi import Depends

router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/register")
async def register(data: RegisterInput):
    try:
        user = {"name": data.name.strip(), "email": data.email.lower(), "password_hash": hash_password(data.password), "created_at": datetime.now(timezone.utc), "is_active": True}
        result = await db.users.insert_one(user)
    except ValueError as exc:
        raise HTTPException(400, str(exc))
    except DuplicateKeyError:
        raise HTTPException(409, "An account with this email already exists")
    return {"access_token": create_token(str(result.inserted_id)), "token_type": "bearer", "user": {"id": str(result.inserted_id), "name": user["name"], "email": user["email"]}}

@router.post("/login")
async def login(data: LoginInput):
    user = await db.users.find_one({"email": data.email.lower(), "is_active": True})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(401, "Incorrect email or password")
    return {"access_token": create_token(str(user["_id"])), "token_type": "bearer", "user": {"id": str(user["_id"]), "name": user["name"], "email": user["email"]}}

@router.get("/me")
async def me(user=Depends(current_user)):
    return {"id": str(user["_id"]), "name": user["name"], "email": user["email"]}
