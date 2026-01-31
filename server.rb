require 'webrick'
require 'json'
require 'fileutils'
require 'base64'

# ファイルパス
LOGS_FILE = File.expand_path('logs.json', File.dirname(__FILE__))
PORTFOLIO_FILE = File.expand_path('portfolio.json', File.dirname(__FILE__))
SETTINGS_FILE = File.expand_path('settings.json', File.dirname(__FILE__))
LOG_IMAGES_DIR = File.expand_path('images/logs', File.dirname(__FILE__))
PORT_IMAGES_DIR = File.expand_path('images/portfolio', File.dirname(__FILE__))

[LOG_IMAGES_DIR, PORT_IMAGES_DIR].each { |dir| FileUtils.mkdir_p(dir) }

server = WEBrick::HTTPServer.new(Port: 8000, DocumentRoot: File.dirname(__FILE__))

# API: 全データ取得
server.mount_proc '/api/all-data' do |req, res|
  res.status = 200
  res.content_type = 'application/json'
  data = {
    logs: JSON.parse(File.read(LOGS_FILE)),
    portfolio: JSON.parse(File.read(PORTFOLIO_FILE)),
    settings: JSON.parse(File.read(SETTINGS_FILE))
  }
  res.body = data.to_json
end

# 一般的な保存・削除処理 (Helper)
def update_json_file(file_path, data, image_dir = nil)
  if data['imageData'] && data['imageName'] && image_dir
    File.open(File.join(image_dir, data['imageName']), 'wb') do |f|
      f.write(Base64.decode64(data['imageData'].split(',')[1]))
    end
    data.delete('imageData')
  end
  
  items = JSON.parse(File.read(file_path))
  existing_index = items.find_index { |l| l['id'] == data['id'] }
  if existing_index
    items[existing_index] = data
  else
    items.unshift(data)
  end
  File.write(file_path, JSON.pretty_generate(items))
end

# API: ログ保存
server.mount_proc '/api/save-post' do |req, res|
  if req.request_method == 'POST'
    update_json_file(LOGS_FILE, JSON.parse(req.body), LOG_IMAGES_DIR)
    res.status = 200; res.body = {status: 'success'}.to_json
  end
end

# API: ポートフォリオ保存
server.mount_proc '/api/save-portfolio' do |req, res|
  if req.request_method == 'POST'
    update_json_file(PORTFOLIO_FILE, JSON.parse(req.body), PORT_IMAGES_DIR)
    res.status = 200; res.body = {status: 'success'}.to_json
  end
end

# API: 削除処理
['/api/delete-post', '/api/delete-portfolio'].each do |path|
  server.mount_proc path do |req, res|
    if req.request_method == 'POST'
      data = JSON.parse(req.body)
      file = path.include?('post') ? LOGS_FILE : PORTFOLIO_FILE
      items = JSON.parse(File.read(file))
      File.write(file, JSON.pretty_generate(items.reject { |l| l['id'] == data['id'] }))
      res.status = 200; res.body = {status: 'success'}.to_json
    end
  end
end

# API: 設定保存
server.mount_proc '/api/save-settings' do |req, res|
  if req.request_method == 'POST'
    File.write(SETTINGS_FILE, JSON.pretty_generate(JSON.parse(req.body)))
    res.status = 200; res.body = {status: 'success'}.to_json
  end
end

trap('INT') { server.shutdown }
puts "Server started at http://localhost:8000"
server.start
