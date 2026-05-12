"""
知识库系统
支持文档上传、向量化存储和语义搜索
"""
import uuid
import json
import hashlib
from pathlib import Path
from typing import List, Dict, Optional, Tuple
from app.core import settings, logger
from app.core.database import SessionLocal
from app.models import Document
from sqlalchemy.orm import Session

# 文档解析库
try:
    from PyPDF2 import PdfReader
    HAS_PDF = True
except ImportError:
    HAS_PDF = False
    logger.warning("PyPDF2 未安装，PDF 解析功能不可用")

try:
    from docx import Document as DocxDocument
    HAS_DOCX = True
except ImportError:
    HAS_DOCX = False
    logger.warning("python-docx 未安装，Word 文档解析功能不可用")


class KnowledgeBase:
    """知识库系统"""
    
    def __init__(self):
        self.embedding_dim = 384  # 典型的小模型维度
    
    def _get_db(self) -> Session:
        """获取数据库会话"""
        db = SessionLocal()
        try:
            return db
        except:
            db.close()
            raise
    
    def _parse_document(self, file_path: str, filename: str) -> str:
        """解析文档内容"""
        ext = Path(filename).suffix.lower()
        
        if ext in ['.txt', '.md']:
            with open(file_path, 'r', encoding='utf-8') as f:
                return f.read()
        elif ext == '.pdf' and HAS_PDF:
            reader = PdfReader(file_path)
            text = []
            for page in reader.pages:
                text.append(page.extract_text())
            return '\n\n'.join(text)
        elif ext in ['.docx', '.doc'] and HAS_DOCX:
            doc = DocxDocument(file_path)
            text = []
            for para in doc.paragraphs:
                text.append(para.text)
            return '\n\n'.join(text)
        else:
            raise ValueError(f"不支持的文档格式: {ext}")
    
    def _generate_embedding(self, text: str) -> List[float]:
        """
        生成文本嵌入向量
        
        注意：这里应该使用真实的 ONNX 模型生成嵌入
        由于需要下载模型文件，暂时返回模拟向量
        """
        # 使用简单的哈希模拟嵌入
        hash_obj = hashlib.sha256(text.encode('utf-8'))
        hash_bytes = hash_obj.digest()
        
        # 生成固定维度的向量
        import struct
        import math
        vector = []
        for i in range(self.embedding_dim):
            byte_idx = i % len(hash_bytes)
            value = (hash_bytes[byte_idx] / 255.0) * 2 - 1
            vector.append(value)
        
        # 归一化
        norm = math.sqrt(sum(x*x for x in vector))
        if norm > 0:
            vector = [x/norm for x in vector]
        
        return vector
    
    def _cosine_similarity(self, vec1: List[float], vec2: List[float]) -> float:
        """计算余弦相似度"""
        if len(vec1) != len(vec2):
            raise ValueError("向量维度不匹配")
        
        dot_product = sum(a*b for a, b in zip(vec1, vec2))
        norm1 = (sum(a*a for a in vec1))**0.5
        norm2 = (sum(b*b for b in vec2))**0.5
        
        if norm1 == 0 or norm2 == 0:
            return 0.0
        
        return dot_product / (norm1 * norm2)
    
    def add_document(self, file_path: str, filename: str, category: str = "general") -> Dict:
        """添加文档到知识库"""
        doc_id = str(uuid.uuid4())
        logger.info(f"添加文档到知识库: {filename} (ID: {doc_id})")
        
        try:
            # 1. 解析文档
            content = self._parse_document(file_path, filename)
            
            # 2. 生成嵌入
            embedding = self._generate_embedding(content)
            
            # 3. 保存到数据库
            db = self._get_db()
            try:
                doc = Document(
                    id=doc_id,
                    name=filename,
                    category=category,
                    content=content,
                    embedding_dim=self.embedding_dim
                )
                db.add(doc)
                
                # 嵌入向量可以单独存储在另一个表或存储介质中
                # 为简单起见，这里将嵌入保存到文件
                embed_dir = Path(settings.MODELS_DIR) / "embeddings"
                embed_dir.mkdir(exist_ok=True)
                embed_file = embed_dir / f"{doc_id}.json"
                with open(embed_file, 'w', encoding='utf-8') as f:
                    json.dump(embedding, f)
                
                db.commit()
                
                return {
                    "document_id": doc_id,
                    "filename": filename,
                    "content_length": len(content),
                    "success": True
                }
            finally:
                db.close()
                
        except Exception as e:
            logger.error(f"添加文档失败: {e}")
            raise
    
    def search_documents(self, query: str, top_k: int = 5) -> List[Dict]:
        """搜索相关文档"""
        logger.info(f"搜索知识库: {query[:50]}...")
        
        try:
            # 1. 为查询生成嵌入
            query_embedding = self._generate_embedding(query)
            
            # 2. 获取所有文档
            db = self._get_db()
            try:
                docs = db.query(Document).all()
                
                # 3. 计算相似度
                results = []
                embed_dir = Path(settings.MODELS_DIR) / "embeddings"
                
                for doc in docs:
                    embed_file = embed_dir / f"{doc.id}.json"
                    if not embed_file.exists():
                        continue
                    
                    with open(embed_file, 'r', encoding='utf-8') as f:
                        doc_embedding = json.load(f)
                    
                    similarity = self._cosine_similarity(query_embedding, doc_embedding)
                    
                    # 返回文档的前 200 字符作为摘要
                    results.append({
                        "document_id": doc.id,
                        "title": doc.name,
                        "snippet": doc.content[:200] + "..." if len(doc.content) > 200 else doc.content,
                        "similarity": float(similarity),
                        "category": doc.category
                    })
                
                # 4. 按相似度排序
                results.sort(key=lambda x: x["similarity"], reverse=True)
                return results[:top_k]
                
            finally:
                db.close()
                
        except Exception as e:
            logger.error(f"搜索文档失败: {e}")
            raise
    
    def delete_document(self, document_id: str) -> bool:
        """删除文档"""
        logger.info(f"删除文档: {document_id}")
        
        try:
            db = self._get_db()
            try:
                doc = db.query(Document).filter(Document.id == document_id).first()
                if not doc:
                    return False
                
                db.delete(doc)
                db.commit()
                
                # 删除嵌入文件
                embed_file = Path(settings.MODELS_DIR) / "embeddings" / f"{document_id}.json"
                if embed_file.exists():
                    embed_file.unlink()
                
                return True
            finally:
                db.close()
        except Exception as e:
            logger.error(f"删除文档失败: {e}")
            return False
    
    def list_documents(self) -> List[Dict]:
        """列出所有文档"""
        db = self._get_db()
        try:
            docs = db.query(Document).all()
            return [
                {
                    "id": d.id,
                    "name": d.name,
                    "category": d.category,
                    "created_at": d.created_at.isoformat() if d.created_at else None,
                    "content_length": len(d.content)
                }
                for d in docs
            ]
        finally:
            db.close()
