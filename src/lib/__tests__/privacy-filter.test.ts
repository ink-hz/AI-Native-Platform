import { PrivacyFilter, ResumePreprocessor } from '../privacy-filter'

describe('PrivacyFilter', () => {
  describe('filterResumeContent', () => {
    it('should filter Chinese phone numbers', () => {
      const content = '联系电话：13812345678'
      const result = PrivacyFilter.filterResumeContent(content)
      
      expect(result.filteredText).toContain('[手机号已隐藏]')
      expect(result.filteredText).not.toContain('13812345678')
      expect(result.sensitiveInfo.hasPhone).toBe(true)
      expect(result.removedFields).toContain('phone')
    })

    it('should filter email addresses while preserving domain', () => {
      const content = '邮箱：test@example.com'
      const result = PrivacyFilter.filterResumeContent(content)
      
      expect(result.filteredText).toContain('[邮箱@example.com]')
      expect(result.filteredText).not.toContain('test@example.com')
      expect(result.sensitiveInfo.hasEmail).toBe(true)
      expect(result.removedFields).toContain('email')
    })

    it('should filter ID numbers', () => {
      // Use a 15-digit ID number that won't be matched by phone pattern
      const content = '身份证号：110101900101123'
      const result = PrivacyFilter.filterResumeContent(content)
      
      expect(result.filteredText).toContain('[身份证号已隐藏]')
      expect(result.sensitiveInfo.hasIdNumber).toBe(true)
      expect(result.removedFields).toContain('idNumber')
    })

    it('should preserve text without sensitive info', () => {
      const content = '熟悉React、TypeScript、Node.js开发'
      const result = PrivacyFilter.filterResumeContent(content)
      
      expect(result.filteredText).toBe(content)
      expect(result.removedFields).toHaveLength(0)
      expect(result.sensitiveInfo.hasPhone).toBe(false)
      expect(result.sensitiveInfo.hasEmail).toBe(false)
    })

    it('should filter multiple sensitive fields', () => {
      const content = '电话：13812345678，邮箱：test@example.com'
      const result = PrivacyFilter.filterResumeContent(content)
      
      expect(result.sensitiveInfo.hasPhone).toBe(true)
      expect(result.sensitiveInfo.hasEmail).toBe(true)
      expect(result.removedFields).toContain('phone')
      expect(result.removedFields).toContain('email')
    })
  })

  describe('hasSensitiveInfo', () => {
    it('should return true when content has phone number', () => {
      expect(PrivacyFilter.hasSensitiveInfo('电话：13812345678')).toBe(true)
    })

    it('should return true when content has email', () => {
      expect(PrivacyFilter.hasSensitiveInfo('邮箱：test@example.com')).toBe(true)
    })

    it('should return false when content has no sensitive info', () => {
      expect(PrivacyFilter.hasSensitiveInfo('熟悉React开发')).toBe(false)
    })
  })

  describe('extractUsefulInfo', () => {
    it('should extract education info', () => {
      const content = '北京大学计算机专业本科毕业'
      const result = PrivacyFilter.extractUsefulInfo(content)
      
      expect(result.educationInfo.length).toBeGreaterThan(0)
    })

    it('should extract work experience', () => {
      const content = '在某公司工作3年，负责前端开发'
      const result = PrivacyFilter.extractUsefulInfo(content)
      
      expect(result.workExperience.length).toBeGreaterThan(0)
    })

    it('should extract skills', () => {
      const content = '熟悉React、精通TypeScript'
      const result = PrivacyFilter.extractUsefulInfo(content)
      
      expect(result.skills.length).toBeGreaterThan(0)
    })
  })
})

describe('ResumePreprocessor', () => {
  describe('preprocessForAI', () => {
    it('should preprocess resume content and return metadata', () => {
      const content = '姓名：张三\n电话：13812345678\n技能：React开发'
      const result = ResumePreprocessor.preprocessForAI(content)
      
      expect(result.metadata.originalLength).toBe(content.length)
      expect(result.metadata.hasContactInfo).toBe(true)
      expect(result.metadata.removedFields).toContain('phone')
      expect(result.processedContent).not.toContain('13812345678')
    })

    it('should add structure tags to content', () => {
      const content = '教育经历\n北京大学计算机专业'
      const result = ResumePreprocessor.preprocessForAI(content)
      
      expect(result.processedContent).toContain('[EDUCATION]')
    })
  })
})
