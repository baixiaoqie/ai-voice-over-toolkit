"""
知识库 API
"""
import uuid
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, HTTPException
from app.services.knowledge_base import KnowledgeBase
from app.schemas import DocumentUploadResponse, SearchQuery, SearchResult, DocumentInfo
from app.core import settings, logger

router = APIRouter(prefix="/knowledge", tags=["知识库"])


@router.post("/upload", response_model=DocumentUploadResponse)
async def upload_document(
    file: UploadFile = File(...),
    category: str = "general"
):
    """上传文档到知识库"""
    try:
        logger.info(f"上传文档: {file.filename}")
        
        # 保存文件
        upload_dir = Path(settings.UPLOAD_DIR)
        upload_dir.mkdir(exist_ok=True)
        
        file_id = str(uuid.uuid4())
        file_ext = Path(file.filename).suffix if file.filename else ".txt"
        save_path = upload_dir / f"{file_id}{file_ext}"
        
        content = await file.read()
        with open(save_path, 'wb') as f:
            f.write(content)
        
        # 添加到知识库
        kb = KnowledgeBase()
        result = kb.add_document(str(save_path), file.filename or "unknown", category)
        
        return DocumentUploadResponse(**result)
        
    except Exception as e:
        logger.error(f"上传文档失败: {e}")
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/search", response_model=list[SearchResult])
async def search(query: SearchQuery):
    """搜索知识库"""
    try:
        kb = KnowledgeBase()
        results = kb.search_documents(query.query, query.top_k)
        return [SearchResult(**r) for r in results]
    except Exception as e:
        logger.error(f"搜索失败: {e}")
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/documents", response_model=list[DocumentInfo])
async def list_documents():
    """列出所有文档"""
    try:
        kb = KnowledgeBase()
        docs = kb.list_documents()
        return [DocumentInfo(**d) for d in docs]
    except Exception as e:
        logger.error(f"获取文档列表失败: {e}")
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/documents/{document_id}")
async def delete_document(document_id: str):
    """删除文档"""
    try:
        kb = KnowledgeBase()
        success = kb.delete_document(document_id)
        if not success:
            raise HTTPException(status_code=404, detail="文档不存在")
        return {"success": True}
    except Exception as e:
        logger.error(f"删除文档失败: {e}")
        raise HTTPException(status_code=400, detail=str(e))
