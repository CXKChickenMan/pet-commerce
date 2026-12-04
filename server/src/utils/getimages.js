const fs = require('fs/promises')
const path = require('path')
const getImages = async (folderName) =>{
    // 读取目录下的所有文件
    const files = await fs.readdir(path.join(__dirname,`../../public/images/${folderName}`))
    // 过滤图片文件
    const filterImages = files.filter(img =>{
        return ['.jpg','.png','.jpeg'].includes(path.extname(img).toLowerCase())
    })
    // 返回前端请求路径
    return filterImages.map(file => {
        return {
            url: `${process.env.SERVER_URL}/images/${folderName}/${file}`,
            title: path.parse(file).name
        }
    })
}

module.exports = getImages