"""
Agent Studio API
"""
from fastapi import APIRouter, HTTPException
from app.services.agent_orchestrator import AgentOrchestrator
from app.services.ai_service import AIProvider
from app.schemas import SkillInfo, RunSkillRequest, RunSkillResponse
from app.core import logger

router = APIRouter(prefix="/agent", tags=["Agent Studio"])


@router.get("/skills", response_model=list[SkillInfo])
async def get_skills():
    """获取所有 Skill"""
    try:
        orchestrator = AgentOrchestrator()
        skills = orchestrator.get_skills()
        return [SkillInfo(**skill) for skill in skills]
    except Exception as e:
        logger.error(f"获取 Skill 列表失败: {e}")
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/skills/{skill_id}", response_model=SkillInfo)
async def get_skill(skill_id: str):
    """获取特定 Skill"""
    try:
        orchestrator = AgentOrchestrator()
        skill = orchestrator.get_skill(skill_id)
        if not skill:
            raise HTTPException(status_code=404, detail="Skill 不存在")
        return SkillInfo(**skill)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"获取 Skill 失败: {e}")
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/run", response_model=RunSkillResponse)
async def run_skill(request: RunSkillRequest):
    """执行 Skill"""
    try:
        orchestrator = AgentOrchestrator()
        
        ai_provider = None
        if request.ai_provider:
            ai_provider = AIProvider(request.ai_provider)
        
        result = orchestrator.run_skill(
            skill_id=request.skill_id,
            task_description=request.task_description,
            enable_knowledge=request.enable_knowledge,
            ai_provider=ai_provider
        )
        
        return RunSkillResponse(**result)
    except Exception as e:
        logger.error(f"执行 Skill 失败: {e}")
        raise HTTPException(status_code=400, detail=str(e))
